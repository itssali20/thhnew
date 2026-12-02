"use server";

import { validateCoupon } from "@/lib/coupons";

export type ApplyCouponState =
  | { ok: true; code: string; percentOff: number }
  | { ok: false; error: string };

/** Checkout: validate a code the customer typed and return its discount. */
export async function applyCoupon(code: string): Promise<ApplyCouponState> {
  const res = await validateCoupon(code);
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, code: res.code, percentOff: res.percentOff };
}
