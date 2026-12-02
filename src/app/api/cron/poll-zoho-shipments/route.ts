import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { pollPendingZohoShipments } from "@/lib/zoho/inventory";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Scheduled Zoho shipment poll, the automatic replacement for the Zoho
 * webhook when Webhooks aren't available on the account's Zoho plan. See
 * pollPendingZohoShipments() for the actual logic (shared with the admin
 * "Check All Pending Shipments" button).
 *
 * Auth: when CRON_SECRET is set, Vercel Cron sends `Authorization: Bearer <secret>`
 * automatically; we reject anything else.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const result = await pollPendingZohoShipments();
  return NextResponse.json(result);
}
