import "server-only";
import { db } from "@/lib/db";
import { sendOrderShippedEmail } from "@/lib/email";
import { subscribeTrackingWebhook } from "@/lib/shipping/ups-tracking";

const APP_URL = process.env.AUTH_URL ?? "http://localhost:3000";

export type MarkShippedInput = {
  /** REAL carrier assigned by the warehouse dispatcher (e.g. "UPS", "FedEx"). */
  carrier: string;
  /** REAL tracking number from the carrier. Required, never fabricate one. */
  trackingNumber: string;
  /** When the warehouse actually shipped it. Defaults to now. */
  shippedAt?: Date;
  /** Zoho's shipment/package id, when this came back from Zoho. */
  zohoShipmentId?: string | null;
};

export type MarkShippedResult =
  | { ok: true; alreadyShipped?: boolean }
  | { ok: false; error: string };

const CARRIER_TRACKING_URL: Record<string, (t: string) => string> = {
  ups: (t) => `https://www.ups.com/track?tracknum=${encodeURIComponent(t)}`,
  fedex: (t) => `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(t)}`,
  usps: (t) => `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(t)}`,
  dhl: (t) => `https://www.dhl.com/en/express/tracking.html?AWB=${encodeURIComponent(t)}`,
};

/** Public tracking URL for a carrier + tracking number. */
export function carrierTrackingUrl(carrier: string | null, trackingNumber: string): string {
  const key = (carrier ?? "").toLowerCase();
  for (const [name, build] of Object.entries(CARRIER_TRACKING_URL)) {
    if (key.includes(name)) return build(trackingNumber);
  }
  // Unknown carrier, fall back to the customer's own order page, which shows
  // the carrier + tracking number.
  return `${APP_URL}/order`;
}

/**
 * THE single path by which an order becomes SHIPPED.
 *
 * This is only ever called once a REAL shipment exists, i.e. the warehouse
 * dispatcher completed the shipment in Zoho and assigned a real carrier and
 * tracking number, which came back to us via the Zoho webhook (or was entered
 * manually by an admin as a fallback).
 *
 * It is deliberately NOT called when an order is paid, and NOT called when an
 * order is pushed to Zoho. Sending an order to the warehouse is not shipping it.
 *
 * Idempotent: an order that already carries a tracking number is left alone, so
 * a repeated webhook can never double-ship or re-email the customer.
 */
export async function markOrderShipped(
  orderId: string,
  input: MarkShippedInput
): Promise<MarkShippedResult> {
  const trackingNumber = input.trackingNumber?.trim();
  const carrier = input.carrier?.trim() || "UPS";

  // Never mark an order shipped without a real tracking number.
  if (!trackingNumber) {
    return { ok: false, error: "A real tracking number is required to mark an order shipped." };
  }

  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { items: { select: { name: true, image: true, finish: true } } },
  });
  if (!order) return { ok: false, error: "Order not found." };

  if (order.trackingNumber) {
    return { ok: true, alreadyShipped: true };
  }
  if (["PENDING", "CANCELLED", "REFUNDED"].includes(order.status)) {
    return { ok: false, error: `An order with status ${order.status} cannot be shipped.` };
  }

  const shippedAt = input.shippedAt ?? new Date();

  // Atomic claim, only the write that still sees a null trackingNumber wins, so
  // a webhook retry racing a manual entry can't ship twice or send two emails.
  const claim = await db.order.updateMany({
    where: { id: orderId, trackingNumber: null },
    data: {
      status: "DISPATCHED", // = Shipped (see OrderStatus docs)
      shippingCarrier: carrier,
      trackingNumber,
      dispatchedAt: shippedAt,
      ...(input.zohoShipmentId ? { zohoShipmentId: input.zohoShipmentId } : {}),
    },
  });
  if (claim.count === 0) return { ok: true, alreadyShipped: true };

  // Watch the parcel so the order flips to DELIVERED on its own (UPS only).
  // Awaited, not fire-and-forget: this function's caller (an admin server
  // action) returns shortly after, and Vercel can freeze the serverless
  // instance the moment the response goes out, killing any promise still
  // in flight (the same bug that made loyalty points award inconsistently).
  if (carrier.toLowerCase().includes("ups")) {
    await subscribeTrackingWebhook(trackingNumber).catch((err) =>
      console.error("[mark-shipped] tracking subscribe failed:", err)
    );
  }

  // NOW, and only now, tell the customer their order has shipped.
  await sendOrderShippedEmail({
    to: order.email,
    customerName: order.fullName?.split(" ")[0] ?? "there",
    orderNumber: order.orderNumber,
    carrier,
    trackingNumber,
    trackingUrl: carrierTrackingUrl(carrier, trackingNumber),
    orderUrl: `${APP_URL}/order/${order.orderNumber}`,
    items: order.items.map((it) => ({ name: it.name, image: it.image, finish: it.finish })),
  }).catch((err) => console.error("[mark-shipped] shipping email failed:", err));

  return { ok: true };
}
