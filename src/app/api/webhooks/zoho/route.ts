import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { markOrderShipped } from "@/lib/shipping/mark-shipped";
import { fetchZohoShipmentForOrder } from "@/lib/zoho/inventory";

/**
 * STEP 5 (push), Zoho → THH Living shipment webhook.
 *
 * The warehouse dispatcher packs the order in Zoho, selects the carrier and
 * assigns the REAL tracking number, and completes the shipment. Zoho then calls
 * this endpoint, and only at that moment does the THH order become SHIPPED and
 * the customer receive their shipping-confirmation email with real tracking.
 *
 * Configure in Zoho Inventory → Settings → Automation → Webhooks, on the
 * "Shipment Created / Shipped" event:
 *
 *   URL:  https://<your-domain>/api/webhooks/zoho?secret=<ZOHO_WEBHOOK_SECRET>
 *
 * We accept a range of payload shapes because Zoho's webhook body differs by
 * module/template, and we fall back to reading the shipment straight from the
 * Zoho API when the payload omits the tracking number. Either way, an order is
 * NEVER marked shipped without a real tracking number.
 *
 * Idempotent: markOrderShipped ignores an order that already has tracking, so a
 * webhook retry can't double-ship or send the email twice.
 */

type ZohoWebhookBody = {
  salesorder_id?: string;
  salesorder?: { salesorder_id?: string; reference_number?: string };
  reference_number?: string;
  tracking_number?: string;
  carrier?: string;
  delivery_method?: string;
  shipment_date?: string;
  date?: string;
  shipment_id?: string;
  shipmentorder?: {
    salesorder_id?: string;
    reference_number?: string;
    tracking_number?: string;
    carrier?: string;
    delivery_method?: string;
    shipment_date?: string;
    date?: string;
    shipment_id?: string;
  };
};

function pick<T>(...vals: (T | undefined | null)[]): T | undefined {
  for (const v of vals) if (v !== undefined && v !== null && v !== "") return v;
  return undefined;
}

export async function POST(req: Request) {
  // Shared-secret check, Zoho webhooks have no signature, so we gate on a
  // secret in the query string (or an X-Zoho-Secret header).
  const expected = process.env.ZOHO_WEBHOOK_SECRET;
  if (expected) {
    const url = new URL(req.url);
    const provided = url.searchParams.get("secret") ?? req.headers.get("x-zoho-secret");
    if (provided !== expected) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
  }

  let body: ZohoWebhookBody;
  try {
    body = (await req.json()) as ZohoWebhookBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const so = body.shipmentorder ?? {};

  const salesOrderId = pick(
    body.salesorder_id,
    body.salesorder?.salesorder_id,
    so.salesorder_id
  );
  const referenceNumber = pick(
    body.reference_number,
    body.salesorder?.reference_number,
    so.reference_number
  );

  if (!salesOrderId && !referenceNumber) {
    return NextResponse.json(
      { ok: false, error: "Payload has no salesorder_id or reference_number" },
      { status: 400 }
    );
  }

  // Match the THH order: by the Zoho sales-order id we stored when we sent it to
  // the warehouse, or by our own order number (Zoho's reference_number).
  const order = await db.order.findFirst({
    where: {
      OR: [
        ...(salesOrderId ? [{ zohoSalesOrderId: String(salesOrderId) }] : []),
        ...(referenceNumber ? [{ orderNumber: String(referenceNumber) }] : []),
      ],
    },
    select: { id: true, orderNumber: true, trackingNumber: true },
  });

  if (!order) {
    return NextResponse.json({ ok: false, error: "No matching THH order" }, { status: 404 });
  }

  // Already shipped, acknowledge so Zoho stops retrying.
  if (order.trackingNumber) {
    return NextResponse.json({ ok: true, alreadyShipped: true, orderNumber: order.orderNumber });
  }

  let trackingNumber = pick(so.tracking_number, body.tracking_number)?.trim();
  let carrier = pick(so.carrier, so.delivery_method, body.carrier, body.delivery_method)?.trim();
  let shipDateRaw = pick(so.shipment_date, so.date, body.shipment_date, body.date);
  let zohoShipmentId = pick(so.shipment_id, body.shipment_id);

  // The webhook payload didn't carry the tracking number, read the real
  // shipment straight from the Zoho API instead.
  if (!trackingNumber) {
    const lookup = await fetchZohoShipmentForOrder(order.id);
    if (!lookup.ok) {
      return NextResponse.json({ ok: false, error: lookup.reason }, { status: 502 });
    }
    if (!lookup.shipped) {
      // Warehouse hasn't actually assigned tracking yet, do NOT mark shipped.
      return NextResponse.json({ ok: true, shipped: false, reason: lookup.reason });
    }
    trackingNumber = lookup.trackingNumber;
    carrier = lookup.carrier;
    zohoShipmentId = lookup.zohoShipmentId ?? undefined;
    shipDateRaw = lookup.shipDate?.toISOString();
  }

  const shippedAt = shipDateRaw ? new Date(shipDateRaw) : undefined;

  const res = await markOrderShipped(order.id, {
    carrier: carrier || "UPS",
    trackingNumber,
    shippedAt: shippedAt && !Number.isNaN(shippedAt.getTime()) ? shippedAt : undefined,
    zohoShipmentId: zohoShipmentId ? String(zohoShipmentId) : null,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    shipped: true,
    orderNumber: order.orderNumber,
    trackingNumber,
    carrier: carrier || "UPS",
    alreadyShipped: res.alreadyShipped ?? false,
  });
}
