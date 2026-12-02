import "server-only";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { sendOrderEmails } from "@/lib/email";
import { awardPoints, consumeStoreCredit } from "@/lib/loyalty";
import { notifyModule } from "@/lib/rbac/notifications";
import { issueCustomerAccountInvite, hasPendingCustomerInvite } from "@/lib/customer-invite";

/**
 * Mark a PENDING order as PAID, clear the buyer's cart, and send the ORDER
 * CONFIRMATION email, exactly ONCE.
 *
 * Called from BOTH the Stripe webhook (source of truth in production) and
 * the order success page (fallback for local dev without the Stripe CLI).
 * The atomic `updateMany … where status = PENDING` guard guarantees the
 * side effects run a single time even if both fire concurrently.
 *
 * IMPORTANT, this deliberately does NOT touch fulfillment:
 *   · it does NOT push the order to Zoho,
 *   · it does NOT create a shipment or a tracking number,
 *   · it does NOT send a shipping-confirmation email.
 *
 * A paid order simply lands in the admin panel as "New Order / Paid". An admin
 * reviews it and clicks "Send to Warehouse" (→ `sendOrderToWarehouse`) to push
 * it to Zoho. The order only becomes SHIPPED once the warehouse dispatcher
 * completes the shipment in Zoho and a REAL tracking number comes back
 * (→ `markOrderShipped`). Sending an order to Zoho is not the same as shipping it.
 */
export async function fulfillOrder(
  orderNumber: string,
  paymentReference?: string
): Promise<void> {
  // Last line of defence before an order is called PAID.
  //
  // Buy-now-pay-later methods (Klarna, Zip, Afterpay, Affirm) and Cash App
  // settle asynchronously: the shopper returns from the provider while the
  // PaymentIntent is still "processing" or "requires_action", and it may yet
  // fail. Re-reading the intent here means no caller, present or future, can
  // mark an order paid on the strength of a redirect alone, which would send a
  // confirmation email and hand the order to the warehouse for money that
  // never arrived.
  if (paymentReference?.startsWith("pi_") && stripe) {
    try {
      const intent = await stripe.paymentIntents.retrieve(paymentReference);
      if (intent.status !== "succeeded") {
        console.warn(
          `[fulfillment] refusing to fulfil ${orderNumber}: PaymentIntent ${paymentReference} is "${intent.status}", not "succeeded".`
        );
        return;
      }
      if (intent.metadata?.orderNumber && intent.metadata.orderNumber !== orderNumber) {
        console.error(
          `[fulfillment] refusing to fulfil ${orderNumber}: PaymentIntent ${paymentReference} belongs to ${intent.metadata.orderNumber}.`
        );
        return;
      }
    } catch (err) {
      // Never fulfil on an unverifiable payment, an outage must not become a
      // free order. The webhook retries, so a genuine payment still lands.
      console.error(`[fulfillment] could not verify ${paymentReference}, not fulfilling:`, err);
      return;
    }
  }

  // Atomic claim: only the call that flips PENDING → PAID proceeds.
  const claim = await db.order.updateMany({
    where: { orderNumber, status: "PENDING" },
    data: {
      status: "PAID",
      ...(paymentReference ? { paymentReference } : {}),
    },
  });

  if (claim.count === 0) return; // already fulfilled, nothing to do

  const order = await db.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });
  if (!order) return;

  // Clear the cart now that payment succeeded.
  if (order.userId) {
    await db.cartItem.deleteMany({ where: { userId: order.userId } });
  }

  // Count the coupon redemption only once payment is confirmed.
  if (order.couponCode) {
    await db.coupon
      .updateMany({
        where: { code: order.couponCode },
        data: { timesRedeemed: { increment: 1 } },
      })
      .catch((err) =>
        console.error("[fulfillment] coupon increment failed:", err)
      );
  }

  // Confirmation emails, built from the order snapshot, not the cart.
  await sendOrderEmails({
    orderNumber: order.orderNumber,
    customerName: order.fullName,
    customerEmail: order.email,
    items: order.items.map((i) => ({
      name: i.name,
      finish: i.finish,
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice),
      image: i.image,
    })),
    subtotal: Number(order.subtotal),
    shipping: Number(order.shipping),
    tax: Number(order.tax),
    discount: Number(order.discount),
    couponCode: order.couponCode,
    storeCredit: Number(order.storeCreditUsed),
    total: Number(order.total),
    address: {
      fullName: order.fullName,
      line1: order.line1,
      line2: order.line2,
      city: order.city,
      postalCode: order.postalCode,
      country: order.country,
    },
  }).catch((err) => console.error("[fulfillment] email failed:", err));

  // Consume any store credit applied to this order. Safe to run here: the
  // atomic PENDING→PAID claim above guarantees this block executes once.
  if (order.userId && Number(order.storeCreditUsed) > 0) {
    await consumeStoreCredit(
      order.userId,
      Number(order.storeCreditUsed),
      order.orderNumber
    ).catch((err) =>
      console.error("[fulfillment] store credit consume failed:", err)
    );
  }

  // Record the official Stripe Tax Transaction for this sale, so it shows up
  // in Stripe's tax reporting/filing, not just charged silently. Only runs
  // once the sale is actually confirmed (not at PENDING creation), a
  // calculation that never turns into a completed sale shouldn't be reported.
  if (order.taxCalculationId && !order.taxTransactionId) {
    try {
      const txn = await stripe.tax.transactions.createFromCalculation({
        calculation: order.taxCalculationId,
        reference: order.orderNumber,
      });
      await db.order.update({ where: { id: order.id }, data: { taxTransactionId: txn.id } });
    } catch (err) {
      console.error("[fulfillment] tax transaction recording failed:", err);
    }
  }

  // Award loyalty points, $1 = 1 point on the paid total (pre-tax).
  // Must be awaited, not fire-and-forget: on Vercel, the serverless function
  // can freeze the instant fulfillOrder's caller returns (a redirect() or the
  // webhook's response), killing any promise still in flight. That's exactly
  // why points were awarded inconsistently, this call raced the function
  // teardown and frequently lost.
  if (order.userId) {
    await awardPoints(
      order.userId,
      order.id,
      order.orderNumber,
      Number(order.subtotal) // points on subtotal, not tax
    ).catch((err) => console.error("[fulfillment] loyalty points failed:", err));
  }

  void notifyModule("ORDERS", {
    title: "New order",
    body: `${order.orderNumber} · ${order.fullName}`,
    link: "/admin/orders",
  });

  // A guest checkout gets an account behind the scenes so they can track this
  // order and check out faster next time, they just need to set a password.
  // Deliberately runs after everything above: it doesn't touch loyalty points,
  // store credit, or cart clearing, those already ran (or didn't) against the
  // order's original guest/signed-in state and shouldn't change retroactively.
  if (!order.userId) {
    await linkOrGuestCheckoutAccount(order.id, order.email, order.fullName, order.phone, order.orderNumber).catch(
      (err) => console.error("[fulfillment] guest account setup failed:", err)
    );
  }

  // Fulfillment stops here, on purpose. The order is now PAID and waiting for an
  // admin to review it and click "Send to Warehouse" in /admin/orders. Nothing is
  // pushed to Zoho, no shipment or tracking number is created, and no shipping
  // email goes out until the warehouse actually ships it.
}

/**
 * Guest checkout follow-up: find or create the account this order's email
 * belongs to, link the order to it, and, if the account has no password yet,
 * send a "set your password" invite so the customer can access it.
 */
async function linkOrGuestCheckoutAccount(
  orderId: string,
  email: string,
  fullName: string,
  phone: string | null,
  orderNumber: string
): Promise<void> {
  let user = await db.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, passwordHash: true },
  });

  if (!user) {
    user = await db.user.create({
      data: {
        name: fullName,
        email,
        phone,
        role: "USER",
        emailVerified: new Date(), // a completed, paid order is a strong signal
      },
      select: { id: true, passwordHash: true },
    });
  }

  await db.order.update({ where: { id: orderId }, data: { userId: user.id } });

  if (!user.passwordHash && !(await hasPendingCustomerInvite(user.id))) {
    await issueCustomerAccountInvite(user.id, orderNumber);
  }
}
