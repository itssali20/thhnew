"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getCartLines, getGuestCartLines, cartTotals } from "@/lib/cart";
import { applyRealTax } from "@/lib/pricing";
import { readGuestCart, clearGuestCart } from "@/lib/guest-cart";
import { getAvailableStoreCredit } from "@/lib/loyalty";
import { getTradeDiscount } from "@/lib/trade";
import { checkoutSchema } from "@/lib/validations";
import { stripe, stripeEnabled } from "@/lib/stripe";
import { fulfillOrder } from "@/lib/fulfillment";
import { validateCoupon } from "@/lib/coupons";
import { getActiveGifts } from "@/lib/gift-with-purchase";

export type CheckoutState =
  | {
      error?: string;
      needsAuth?: boolean;
      clientSecret?: string;
      orderNumber?: string;
      // Sent to Stripe at payment confirmation for AVS (Address Verification
      // Service), matching the customer/order snapshot, not re-collected by
      // the Payment Element itself, see StripePaymentPanel.
      billing?: {
        name: string;
        email: string;
        phone?: string | null;
        address: {
          line1: string;
          line2?: string | null;
          city: string;
          state?: string | null;
          postal_code: string;
          country: string;
        };
      };
    }
  | undefined;

function generateOrderNumber(): string {
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `THH-${code}`;
}

/**
 * Start checkout, works for both signed-in users (DB cart) and guests (cookie cart).
 *  1. Validate shipping form
 *  2. Read cart from DB (logged-in) or guest cookie
 *  3. Create a PENDING Order + OrderItems
 *  4. Create a Stripe embedded Checkout Session and return its client secret,
 *     so <CheckoutForm> can mount the payment panel in place, on this same
 *     page, instead of redirecting to a Stripe-hosted page.
 *
 * Fulfillment (PAID + cart cleared + emails) happens in the Stripe webhook
 *, see src/app/api/webhooks/stripe/route.ts and src/lib/fulfillment.ts.
 */
export async function placeOrder(
  _prev: CheckoutState,
  formData: FormData
): Promise<CheckoutState> {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  // Re-check block status fresh on every checkout, in case this customer was
  // blocked after their session/JWT was already issued.
  if (userId) {
    const account = await db.user.findUnique({ where: { id: userId }, select: { blocked: true } });
    if (account?.blocked) {
      return { error: "This account has been blocked and can no longer place orders." };
    }
  }

  const lines = userId
    ? await getCartLines(userId)
    : await getGuestCartLines(await readGuestCart());

  if (lines.length === 0) return { error: "Your bag is empty." };

  const parsed = checkoutSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const rawCode = String(formData.get("couponCode") ?? "").trim();
  let couponCode: string | null = null;
  let couponPercent = 0;
  if (rawCode) {
    const res = await validateCoupon(rawCode);
    if (!res.ok) return { error: res.error };
    couponCode = res.code;
    couponPercent = res.percentOff;
  }

  // Trade members get an automatic discount. We never stack it on top of a
  // coupon, the customer simply gets whichever is the better single rate.
  const tradePercent = userId ? await getTradeDiscount(userId) : 0;
  const percentOff = Math.max(couponPercent, tradePercent);

  // Store credit, only for signed-in users who opted in. Always re-read the
  // real balance server-side; never trust the client's flag for the amount.
  const wantsCredit = String(formData.get("useStoreCredit") ?? "") === "1";
  let availableCredit = 0;
  if (userId && wantsCredit) {
    availableCredit = await getAvailableStoreCredit(userId);
  }

  const estimate = cartTotals(lines, percentOff, availableCredit);
  const data = parsed.data;
  const orderNumber = generateOrderNumber();

  // Billing address, defaults to the shipping address above, or a separate
  // one the customer entered after unchecking "Same as shipping". Sent to
  // Stripe with the charge so the card issuer's AVS check has a real address
  // and ZIP to verify, improving approval rates and reducing chargebacks.
  const billingSameAsShipping = String(formData.get("billingSameAsShipping") ?? "") === "1";
  const billing = billingSameAsShipping
    ? {
        fullName: data.fullName,
        line1: data.line1,
        line2: data.line2 || null,
        city: data.city,
        state: data.state || null,
        postalCode: data.postalCode,
        country: data.country,
      }
    : {
        fullName: (data.billingFullName || data.fullName).trim(),
        line1: (data.billingLine1 || "").trim(),
        line2: data.billingLine2?.trim() || null,
        city: (data.billingCity || "").trim(),
        state: data.billingState?.trim() || null,
        postalCode: (data.billingPostalCode || "").trim(),
        country: (data.billingCountry || "United States").trim(),
      };
  if (!billingSameAsShipping && (!billing.line1 || !billing.city || !billing.postalCode)) {
    return { error: "Enter a complete billing address, or check \"Same as shipping\"." };
  }

  // Real, jurisdiction-accurate tax (Stripe Tax), replaces the flat-rate
  // estimate shown live in the cart summary now that we have the customer's
  // actual shipping address. Returns $0 tax for any state THH Living isn't
  // registered to collect in (currently only Florida), that's the legally
  // correct behavior, not a bug, see Stripe Dashboard -> Settings -> Tax.
  // Falls back to the flat estimate if the API call itself fails, an order
  // should never be blocked by a tax-calculation outage.
  const discountFactor = 1 - percentOff / 100;
  let realTax = estimate.tax;
  let taxCalculationId: string | null = null;
  if (stripeEnabled) {
    try {
      const calc = await stripe.tax.calculations.create({
        currency: "usd",
        line_items: lines.map((l) => ({
          amount: Math.round(l.unitPrice * l.quantity * discountFactor * 100),
          reference: l.productId,
        })),
        ...(estimate.shipping > 0
          ? { shipping_cost: { amount: Math.round(estimate.shipping * 100) } }
          : {}),
        customer_details: {
          address: {
            line1: data.line1,
            line2: data.line2 || undefined,
            city: data.city,
            state: data.state || undefined,
            postal_code: data.postalCode,
            country: data.country === "United States" ? "US" : data.country,
          },
          address_source: "shipping",
        },
      });
      realTax = calc.tax_amount_exclusive / 100;
      taxCalculationId = calc.id;
    } catch (err) {
      console.error("[tax] calculation failed, falling back to the flat-rate estimate:", err);
    }
  }
  const { subtotal, shipping, tax, discount, total, storeCredit, amountDue } = applyRealTax(
    estimate,
    realTax,
    availableCredit
  );

  // Gift With Purchase, a $0 line per unique gift unlocked by what's actually
  // in the cart. Never affects subtotal/shipping/tax/total, those are computed
  // above from the paid lines only.
  const gifts = await getActiveGifts(lines.map((l) => l.productId));

  await db.order.create({
    data: {
      orderNumber,
      userId, // null for guests, Order.userId is already nullable in schema
      email: data.email,
      status: "PENDING",
      subtotal,
      shipping,
      tax,
      discount,
      taxCalculationId,
      storeCreditUsed: storeCredit,
      couponCode,
      total,
      fullName: data.fullName,
      line1: data.line1,
      line2: data.line2 || null,
      city: data.city,
      state: data.state || null,
      postalCode: data.postalCode,
      country: data.country,
      phone: data.phone || null,
      billingFullName: billing.fullName,
      billingLine1: billing.line1,
      billingLine2: billing.line2,
      billingCity: billing.city,
      billingState: billing.state,
      billingPostalCode: billing.postalCode,
      billingCountry: billing.country,
      paymentMethod: stripeEnabled ? "stripe" : "mock",
      items: {
        create: [
          ...lines.map((l) => ({
            productId: l.productId,
            name: l.name,
            finish: l.finish,
            image: l.image,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
          })),
          ...gifts.map((g) => ({
            productId: g.giftProductId,
            name: `${g.name} (Free Gift)`,
            finish: null,
            image: g.image,
            unitPrice: 0,
            quantity: 1,
          })),
        ],
      },
    },
  });

  // No Stripe keys, instant demo confirmation.
  if (!stripeEnabled) {
    if (!userId) await clearGuestCart();
    await fulfillOrder(orderNumber, `MOCK-${Date.now()}`);
    redirect(`/order/${orderNumber}`);
  }

  // Store credit covers the whole order, nothing left to charge.
  if (amountDue <= 0) {
    await fulfillOrder(orderNumber, `CREDIT-${Date.now()}`);
    redirect(`/order/${orderNumber}`);
  }

  // amountDue already nets out the % discount and store credit, a single
  // PaymentIntent for that amount replaces the old line-items + a temporary
  // Stripe coupon for store credit, our own Order Summary card already shows
  // the itemized breakdown, Stripe's panel doesn't need to duplicate it.
  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(amountDue * 100),
    currency: "usd",
    metadata: { orderNumber, ...(userId ? { userId } : {}) },
    // Explicitly restricted to exactly what's required, card (which Apple
    // Pay/Google Pay ride on automatically once eligible) plus the three
    // buy-now-pay-later options, nothing else, no automatic Dashboard-driven
    // expansion into crypto/Cash App/Amazon Pay/etc.
    payment_method_types: ["card", "affirm", "zip", "klarna"],
  });

  await db.order.update({
    where: { orderNumber },
    data: { paymentReference: paymentIntent.id },
  });

  if (!paymentIntent.client_secret) return { error: "Could not start payment. Try again." };

  // Guest cart is cleared on the order success page after payment is confirmed,
  // so an abandoned payment attempt leaves the cookie intact for retry.
  return {
    clientSecret: paymentIntent.client_secret,
    orderNumber,
    billing: {
      name: billing.fullName,
      email: data.email,
      phone: data.phone || null,
      address: {
        line1: billing.line1,
        line2: billing.line2,
        city: billing.city,
        state: billing.state,
        postal_code: billing.postalCode,
        country: billing.country === "United States" ? "US" : billing.country,
      },
    },
  };
}

export type TrackState = { error?: string } | undefined;

/** Look up an order by number + email, then redirect to its status page. */
export async function trackOrder(
  _prev: TrackState,
  formData: FormData
): Promise<TrackState> {
  const orderNumber = String(formData.get("orderId") ?? "").trim().toUpperCase();
  const email = String(formData.get("email") ?? "").trim();

  if (!orderNumber || !email) {
    return { error: "Enter your order number and email." };
  }

  const order = await db.order.findFirst({
    where: {
      orderNumber,
      email: { equals: email, mode: "insensitive" },
    },
    select: { orderNumber: true },
  });

  if (!order) return { error: "No matching order found. Check your details." };

  redirect(`/order/${order.orderNumber}`);
}
