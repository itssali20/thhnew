import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { pollTrackingStatus, isTrackingAutomationConfigured } from "@/lib/shipping/ups-tracking";
import { applyDeliveredEvent } from "@/lib/shipping/delivery-event";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Scheduled tracking poll, the primary automatic delivery-detection mechanism.
 * Vercel Cron hits this on a schedule (see vercel.json). For every dispatched-
 * but-not-delivered order, it asks UPS for the live status and flips the order
 * to DELIVERED (with UPS's own timestamp) as soon as it's delivered.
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

  if (!isTrackingAutomationConfigured()) {
    return NextResponse.json({ ok: true, skipped: "UPS tracking not configured" });
  }

  const orders = await db.order.findMany({
    where: {
      deliveredAt: null,
      trackingNumber: { not: null },
      status: { in: ["DISPATCHED", "IN_PRODUCTION", "PAID"] },
    },
    select: { id: true, orderNumber: true, trackingNumber: true },
    take: 100,
  });

  let delivered = 0;
  let checked = 0;
  const results: { order: string; status: string }[] = [];

  for (const order of orders) {
    if (!order.trackingNumber) continue;
    checked++;
    const res = await pollTrackingStatus(order.trackingNumber);
    if (!res) {
      results.push({ order: order.orderNumber, status: "poll-failed" });
      continue;
    }
    if (res.status === "DELIVERED") {
      await applyDeliveredEvent(order.trackingNumber, res.deliveredAt);
      delivered++;
    }
    results.push({ order: order.orderNumber, status: res.status });
  }

  return NextResponse.json({ ok: true, checked, delivered, results });
}
