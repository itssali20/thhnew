import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCartLines, cartTotals } from "@/lib/cart";
import { sendAbandonedCartEmail } from "@/lib/email";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** How long a cart must sit untouched before it counts as abandoned. */
const ABANDON_AFTER_MINUTES = 5;

/**
 * No reminder while a customer has an order this recent. Covers the whole
 * window from starting checkout to a buy-now-pay-later provider settling, and
 * well past a normal card payment, so nobody is chased over a bag they've
 * already bought.
 */
const ORDER_QUIET_HOURS = 24;

/**
 * Scheduled every 5 minutes (see vercel.json). Only ever covers signed-in
 * users, a guest cart lives purely in a browser cookie (see
 * src/lib/guest-cart.ts) with no server-side trace and no known email
 * address, there is nothing to sweep for or send to.
 *
 * A user is eligible when their cart's last activity (the most recently
 * touched CartItem, add or quantity change) is at least ABANDON_AFTER_MINUTES
 * old, and we haven't already sent a reminder for that same idle period.
 * `cartAbandonedEmailSentAt` is compared against last activity rather than
 * just checked for existence, so a customer who returns and changes their
 * cart later becomes eligible for a fresh reminder instead of being
 * permanently silenced after the first email.
 *
 * Auth: when CRON_SECRET is set, Vercel Cron sends `Authorization: Bearer
 * <secret>` automatically; we reject anything else.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const cutoff = new Date(Date.now() - ABANDON_AFTER_MINUTES * 60 * 1000);

  // Each user's most recent cart activity, in one aggregate query rather than
  // loading every cart line for every user with something in their bag.
  const lastActivityByUser = await db.cartItem.groupBy({
    by: ["userId"],
    _max: { updatedAt: true },
  });

  const candidates = lastActivityByUser.filter(
    (row) => row._max.updatedAt && row._max.updatedAt <= cutoff
  );

  let sent = 0;
  const results: { email: string; status: string }[] = [];

  for (const candidate of candidates) {
    const lastActivity = candidate._max.updatedAt!;

    const user = await db.user.findUnique({
      where: { id: candidate.userId },
      select: { email: true, name: true, cartAbandonedEmailSentAt: true, blocked: true },
    });
    if (!user || user.blocked) continue;

    // Already reminded for this exact idle period, wait for either a new
    // cart change (pushes lastActivity forward) or don't re-send at all.
    if (user.cartAbandonedEmailSentAt && user.cartAbandonedEmailSentAt >= lastActivity) {
      continue;
    }

    // Don't chase someone who is mid-checkout or has already bought.
    //
    // The cart is only emptied once payment actually succeeds (see
    // fulfillOrder), which is right: a failed attempt must leave the bag
    // intact to retry. But it means a customer who has just placed an order
    // still has a full cart, and a buy-now-pay-later order can sit PENDING for
    // minutes while the provider settles. Without this the shop emails
    // "you left something behind" to someone who is buying, or has just
    // bought, that exact item.
    const recentOrder = await db.order.findFirst({
      where: {
        userId: candidate.userId,
        status: { not: "CANCELLED" },
        createdAt: { gte: new Date(Date.now() - ORDER_QUIET_HOURS * 60 * 60 * 1000) },
      },
      select: { id: true },
    });
    if (recentOrder) continue;

    const lines = await getCartLines(candidate.userId);
    if (lines.length === 0) continue; // emptied between the groupBy and now

    const totals = cartTotals(lines);

    try {
      await sendAbandonedCartEmail({
        to: user.email,
        name: user.name?.split(" ")[0] ?? "there",
        items: lines.map((l) => ({
          name: l.name,
          finish: l.finish,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          image: l.image,
        })),
        subtotal: totals.subtotal,
      });
      await db.user.update({
        where: { id: candidate.userId },
        data: { cartAbandonedEmailSentAt: new Date() },
      });
      sent++;
      results.push({ email: user.email, status: "sent" });
    } catch (err) {
      console.error("[abandoned-cart] send failed for", user.email, err);
      results.push({ email: user.email, status: "failed" });
    }
  }

  return NextResponse.json({ ok: true, checked: candidates.length, sent, results });
}
