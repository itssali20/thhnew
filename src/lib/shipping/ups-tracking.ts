import "server-only";
import { upsConfigured, upsApiBase, getUpsAccessToken } from "./ups-client";

/**
 * UPS Tracking, two mechanisms:
 *
 *  1. POLLING (primary, works with just Client ID/Secret/Account): a scheduled
 *     job calls the Track API for every in-transit shipment and flips the order
 *     to DELIVERED using UPS's own delivery timestamp. See pollTrackingStatus +
 *     /api/cron/poll-tracking.
 *
 *  2. WEBHOOK (optional real-time layer): if UPS_WEBHOOK_URL + UPS_WEBHOOK_CREDENTIAL
 *     are set and the destination is registered in the UPS portal, UPS pushes
 *     activity to /api/webhooks/ups the moment it happens.
 *
 * Either way, delivery detection is automatic, nobody clicks "Mark Delivered".
 */

const webhookConfigured =
  upsConfigured && !!process.env.UPS_WEBHOOK_URL && !!process.env.UPS_WEBHOOK_CREDENTIAL;

export type NormalizedTrackingStatus =
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "EXCEPTION"
  | "UNKNOWN";

/**
 * Map a UPS activity status to our internal status. UPS reports a single-letter
 * `status.type` (D=Delivered, I=In Transit, X=Exception, M=Manifest, P=Pickup,
 * O/OT=Out for Delivery) plus a human `status.description`.
 */
export function normalizeUpsStatus(
  statusType?: string,
  statusCode?: string,
  description?: string
): NormalizedTrackingStatus {
  const type = (statusType ?? "").toUpperCase();
  const code = (statusCode ?? "").toUpperCase();
  const desc = (description ?? "").toUpperCase();

  if (type === "D" || code === "D" || desc.includes("DELIVERED")) return "DELIVERED";
  if (type === "O" || code === "OT" || desc.includes("OUT FOR DELIVERY")) return "OUT_FOR_DELIVERY";
  if (type === "X" || code === "X" || desc.includes("EXCEPTION")) return "EXCEPTION";
  if (type === "I" || type === "P" || desc.includes("TRANSIT") || desc.includes("PICKED UP")) return "IN_TRANSIT";
  return "UNKNOWN";
}

export type TrackingResult = {
  status: NormalizedTrackingStatus;
  deliveredAt?: Date;
  description?: string;
  raw?: unknown;
};

/** Parse a UPS activity date (YYYYMMDD) + time (HHMMSS) into a Date. */
function parseUpsDateTime(date?: string, time?: string): Date | undefined {
  if (!date || date.length !== 8) return undefined;
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(4, 6)) - 1;
  const d = Number(date.slice(6, 8));
  const hh = time && time.length >= 2 ? Number(time.slice(0, 2)) : 0;
  const mm = time && time.length >= 4 ? Number(time.slice(2, 4)) : 0;
  const ss = time && time.length >= 6 ? Number(time.slice(4, 6)) : 0;
  const dt = new Date(y, m, d, hh, mm, ss);
  return Number.isNaN(dt.getTime()) ? undefined : dt;
}

/**
 * Poll the UPS Track API for one tracking number. Returns the normalized latest
 * status and, when delivered, the carrier's delivery timestamp. Returns null
 * only when UPS isn't configured or the request fails.
 */
export async function pollTrackingStatus(trackingNumber: string): Promise<TrackingResult | null> {
  if (!upsConfigured) return null;
  const token = await getUpsAccessToken();
  if (!token) return null;

  try {
    const res = await fetch(`${upsApiBase()}/api/track/v1/details/${encodeURIComponent(trackingNumber)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        transId: `poll-${trackingNumber}`.slice(0, 32),
        transactionSrc: "thhliving-tracking",
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      // 404 simply means UPS has no scan yet, treat as unknown, not an error.
      if (res.status !== 404) console.error("[ups-tracking] poll error:", res.status, await res.text());
      return { status: "UNKNOWN" };
    }
    const json = await res.json();
    const shipment = json?.trackResponse?.shipment?.[0];
    const pkg = shipment?.package?.[0];
    const activities: Record<string, unknown>[] = Array.isArray(pkg?.activity) ? pkg.activity : [];
    if (activities.length === 0) return { status: "UNKNOWN", raw: json };

    // Newest activity first.
    const latest = activities[0];
    const status = latest?.status as Record<string, unknown> | undefined;
    const normalized = normalizeUpsStatus(
      status?.type as string,
      status?.code as string,
      status?.description as string
    );

    if (normalized === "DELIVERED") {
      // Prefer the explicit delivery activity's timestamp.
      const deliveredAct =
        activities.find((a) => {
          const s = a?.status as Record<string, unknown> | undefined;
          return normalizeUpsStatus(s?.type as string, s?.code as string, s?.description as string) === "DELIVERED";
        }) ?? latest;
      const deliveredAt = parseUpsDateTime(deliveredAct?.date as string, deliveredAct?.time as string) ?? new Date();
      return { status: "DELIVERED", deliveredAt, description: status?.description as string, raw: json };
    }

    return { status: normalized, description: status?.description as string, raw: json };
  } catch (err) {
    console.error("[ups-tracking] poll failed:", err);
    return null;
  }
}

/**
 * Subscribe a tracking number to UPS push notifications (optional real-time
 * layer). No-op unless the webhook destination is configured.
 */
export async function subscribeTrackingWebhook(trackingNumber: string): Promise<boolean> {
  if (!webhookConfigured) return true;
  const token = await getUpsAccessToken();
  if (!token) return false;

  try {
    const res = await fetch(`${upsApiBase()}/api/track/v1/subscription/webhook`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        credential: process.env.UPS_WEBHOOK_CREDENTIAL!,
      },
      body: JSON.stringify({
        locale: "en_US",
        trackingNumberList: [trackingNumber],
        destination: { url: process.env.UPS_WEBHOOK_URL },
      }),
    });
    if (!res.ok) {
      console.error("[ups-tracking] subscription error:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("[ups-tracking] subscription failed:", err);
    return false;
  }
}

/** True when automatic delivery detection is available (polling needs only the core UPS creds). */
export function isTrackingAutomationConfigured(): boolean {
  return upsConfigured;
}

export function isWebhookConfigured(): boolean {
  return webhookConfigured;
}
