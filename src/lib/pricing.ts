import { formatPrice } from "@/lib/utils";

// Flat-rate stand-in shown live in the cart/checkout summary before the
// customer has finished entering a shipping address. The real, jurisdiction
// -accurate amount (via Stripe Tax, see src/actions/orders.ts) replaces this
// once the order is actually placed, this is only ever what's displayed as
// "Estimated Tax" while typing, never what's actually charged.
export const TAX_RATE = 0.08;

/** Standard UPS Ground rate for any line that isn't admin-marked free-shipping-eligible. */
export const STANDARD_SHIPPING_RATE = 15;

const round2 = (n: number) => Math.round(n * 100) / 100;

export type Totals = {
  subtotal: number;
  discount: number;
  discountedSubtotal: number;
  /** Discounted subtotal of only the non-free-shipping-eligible lines, $0 shipping requires this to be <= 0. */
  discountedNonEligibleSubtotal: number;
  shipping: number;
  tax: number;
  /** Grand total before store credit is applied. */
  total: number;
  /** Store credit actually applied (never exceeds `total`). */
  storeCredit: number;
  /** What the customer actually pays after store credit. */
  amountDue: number;
};

/**
 * Single source of truth for order money math, shared by the cart, the
 * checkout summary (client) and order creation (server) so they never drift.
 *
 * Shipping: each line is either admin-marked "Free Shipping Eligible" (always
 * ships free) or not, that admin flag is the ONLY thing that makes a line
 * ship free, there is no order-value threshold. `nonEligibleSubtotal` is the
 * pre-discount subtotal of only the non-eligible lines, defaulting to the
 * full `subtotal` so callers that don't pass it (or carts with no eligible
 * products) get the original whole-order behavior unchanged. Shipping is
 * $0 only when every line in the cart is eligible (nonEligibleSubtotal <= 0),
 * otherwise the flat standard rate applies to the whole order, regardless of
 * how large the order is.
 * Tax is applied to the discounted subtotal only (not to shipping).
 * Store credit is applied last, as a tender against the grand total (like a
 * gift card), and is clamped so it can never exceed the total.
 */
export function computeTotals(
  subtotal: number,
  discountPercent = 0,
  storeCredit = 0,
  nonEligibleSubtotal: number = subtotal
): Totals {
  const pct = Math.min(Math.max(discountPercent, 0), 100);
  const discount = round2(subtotal * (pct / 100));
  const discountedSubtotal = round2(subtotal - discount);
  const discountedNonEligible = round2(nonEligibleSubtotal * (1 - pct / 100));
  const shipping = discountedNonEligible <= 0 ? 0 : STANDARD_SHIPPING_RATE;
  const tax = round2(discountedSubtotal * TAX_RATE);
  const total = round2(discountedSubtotal + shipping + tax);
  const appliedCredit = round2(Math.min(Math.max(storeCredit, 0), total));
  const amountDue = round2(total - appliedCredit);
  return {
    subtotal: round2(subtotal),
    discount,
    discountedSubtotal,
    discountedNonEligibleSubtotal: discountedNonEligible,
    shipping,
    tax,
    total,
    storeCredit: appliedCredit,
    amountDue,
  };
}

/**
 * Swap the flat-rate tax estimate for a real, jurisdiction-accurate amount
 * (from Stripe Tax, computed once the customer's actual shipping address is
 * known at order placement) and recompute everything downstream of it.
 * Store credit is re-clamped against the corrected total, `storeCreditInput`
 * is the customer's raw available balance, not the already-clamped `t.storeCredit`.
 */
export function applyRealTax(t: Totals, realTax: number, storeCreditInput: number): Totals {
  const tax = round2(Math.max(realTax, 0));
  const total = round2(t.discountedSubtotal + t.shipping + tax);
  const appliedCredit = round2(Math.min(Math.max(storeCreditInput, 0), total));
  const amountDue = round2(total - appliedCredit);
  return { ...t, tax, total, storeCredit: appliedCredit, amountDue };
}

/** Display label for a computed shipping amount, e.g. "Free UPS Ground" or "$15.00 · UPS Ground". */
export function shippingLabel(shipping: number): string {
  if (shipping === 0) return "Free UPS Ground";
  return `${formatPrice(shipping)} · UPS Ground`;
}
