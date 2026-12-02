import Stripe from "stripe";

/**
 * Single Stripe client reused across the app (and hot-reloads in dev).
 * apiVersion is intentionally omitted so the account's default pinned
 * version is used, avoids mismatches when the SDK is upgraded.
 */
const globalForStripe = globalThis as unknown as { stripe: Stripe | undefined };

const secretKey = process.env.STRIPE_SECRET_KEY;

export const stripe =
  globalForStripe.stripe ??
  (secretKey
    ? new Stripe(secretKey, { typescript: true, appInfo: { name: "THH Living" } })
    : (null as unknown as Stripe));

if (process.env.NODE_ENV !== "production" && secretKey) {
  globalForStripe.stripe = stripe;
}

/** True when Stripe keys are configured. Lets the app degrade gracefully. */
export const stripeEnabled = Boolean(secretKey);
