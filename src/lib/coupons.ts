import "server-only";
import { db } from "@/lib/db";

export type CouponResult =
  | { ok: true; code: string; percentOff: number }
  | { ok: false; error: string };

/** Normalize a code the way it's stored: trimmed, upper-cased, no spaces. */
export function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

/**
 * Validate a coupon for use at checkout. Re-run on the server at order time, 
 * never trust a discount the client claims to have applied.
 */
export async function validateCoupon(rawCode: string): Promise<CouponResult> {
  const code = normalizeCode(rawCode);
  if (!code) return { ok: false, error: "Enter a coupon code." };

  const coupon = await db.coupon.findUnique({ where: { code } });

  if (!coupon || !coupon.active) {
    return { ok: false, error: "This coupon code isn't valid." };
  }
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    return { ok: false, error: "This coupon has expired." };
  }
  if (
    coupon.maxRedemptions != null &&
    coupon.timesRedeemed >= coupon.maxRedemptions
  ) {
    return { ok: false, error: "This coupon has reached its redemption limit." };
  }

  return { ok: true, code: coupon.code, percentOff: coupon.percentOff };
}
