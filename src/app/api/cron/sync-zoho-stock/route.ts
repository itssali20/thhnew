import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { syncStockLevels } from "@/lib/zoho/inventory";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Scheduled Zoho Inventory stock pull. Vercel Cron hits this on a schedule
 * (see vercel.json) to keep Product.stock in sync with Zoho's on-hand
 * quantities, so the storefront never oversells.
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

  const result = await syncStockLevels();
  return NextResponse.json(result);
}
