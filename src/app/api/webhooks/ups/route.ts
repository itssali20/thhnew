import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { normalizeUpsStatus } from "@/lib/shipping/ups-tracking";
import { applyDeliveredEvent } from "@/lib/shipping/delivery-event";

export const runtime = "nodejs";

/**
 * UPS Tracking API webhook, receives push notifications for subscribed
 * tracking numbers (see subscribeTrackingWebhook). When UPS reports a package
 * as delivered, the matching order is flipped to DELIVERED and its
 * `deliveredAt` is set from UPS's own activity timestamp automatically, no
 * admin action required.
 *
 * Verified via the `credential` header UPS echoes back, which must match
 * UPS_WEBHOOK_CREDENTIAL (the secret you registered with UPS for this
 * webhook destination).
 */
export async function POST(req: NextRequest) {
  const credential = req.headers.get("credential") ?? req.headers.get("Credential");
  const expected = process.env.UPS_WEBHOOK_CREDENTIAL;

  if (!expected || credential !== expected) {
    return NextResponse.json({ error: "Invalid credential" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // UPS's payload nests activity under trackResponse.shipment[].package[].activity[]
  const shipments = (body as Record<string, unknown>)?.trackResponse as
    | { shipment?: unknown[] }
    | undefined;
  const shipmentList = Array.isArray(shipments?.shipment) ? shipments!.shipment : [body];

  for (const shipment of shipmentList as Record<string, unknown>[]) {
    const packages = Array.isArray(shipment?.package) ? shipment.package : [shipment];
    for (const pkg of packages as Record<string, unknown>[]) {
      const trackingNumber = (pkg?.trackingNumber as string) ?? (shipment?.trackingNumber as string);
      const activities = Array.isArray(pkg?.activity) ? pkg.activity : [];
      if (!trackingNumber || activities.length === 0) continue;

      // Activities are typically newest-first; take the latest.
      const latest = activities[0] as Record<string, unknown>;
      const status = latest?.status as Record<string, unknown> | undefined;
      const normalized = normalizeUpsStatus(
        status?.type as string,
        status?.code as string,
        status?.description as string
      );

      if (normalized === "DELIVERED") {
        const dateStr = latest?.date as string | undefined; // YYYYMMDD
        const timeStr = latest?.time as string | undefined; // HHMMSS
        let carrierTimestamp: Date | undefined;
        if (dateStr && dateStr.length === 8) {
          const y = Number(dateStr.slice(0, 4));
          const m = Number(dateStr.slice(4, 6)) - 1;
          const d = Number(dateStr.slice(6, 8));
          const hh = timeStr ? Number(timeStr.slice(0, 2)) : 0;
          const mm = timeStr ? Number(timeStr.slice(2, 4)) : 0;
          const ss = timeStr ? Number(timeStr.slice(4, 6)) : 0;
          carrierTimestamp = new Date(y, m, d, hh, mm, ss);
        }
        await applyDeliveredEvent(trackingNumber, carrierTimestamp);
      }
    }
  }

  // UPS requires a fast 2xx ack regardless of internal processing outcome.
  return NextResponse.json({ ok: true });
}
