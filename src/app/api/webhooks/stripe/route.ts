import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { fulfillOrder } from "@/lib/fulfillment";

// Stripe needs the raw body + Node runtime for signature verification.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

export async function POST(req: Request) {
  if (!stripe || !webhookSecret) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("[stripe-webhook] signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      // Checkout (card, confirmed inline) and any redirect-based method
      // (Klarna) both land here once the payment has actually succeeded.
      case "payment_intent.succeeded": {
        const intent = event.data.object as Stripe.PaymentIntent;
        const orderNumber = intent.metadata?.orderNumber;
        if (orderNumber) await fulfillOrder(orderNumber, intent.id);
        break;
      }

      // Legacy events from the old hosted-Checkout integration, kept
      // harmlessly in case a session created before the switch is still
      // in flight. New orders no longer create Checkout Sessions at all.
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.payment_status === "paid") {
          const orderNumber = session.metadata?.orderNumber;
          if (orderNumber) {
            const paymentRef =
              typeof session.payment_intent === "string"
                ? session.payment_intent
                : session.payment_intent?.id;
            await fulfillOrder(orderNumber, paymentRef);
          }
        }
        break;
      }
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderNumber = session.metadata?.orderNumber;
        if (orderNumber) await fulfillOrder(orderNumber);
        break;
      }

      // A buy-now-pay-later payment (Klarna, Zip, Afterpay, Affirm) that the
      // provider ultimately declined, or that the shopper abandoned at the
      // provider. The order is still PENDING, so cancel it rather than leave
      // it sitting in the admin panel looking like it might yet be paid.
      case "payment_intent.payment_failed":
      case "payment_intent.canceled": {
        const intent = event.data.object as Stripe.PaymentIntent;
        const orderNumber = intent.metadata?.orderNumber;
        if (orderNumber) {
          const result = await db.order.updateMany({
            where: { orderNumber, status: "PENDING" },
            data: { status: "CANCELLED" },
          });
          if (result.count > 0) {
            console.warn(
              `[stripe-webhook] order ${orderNumber} cancelled, payment ${event.type} (${intent.id}).`
            );
          }
        }
        break;
      }

      case "checkout.session.async_payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderNumber = session.metadata?.orderNumber;
        if (orderNumber) {
          await db.order.updateMany({
            where: { orderNumber, status: "PENDING" },
            data: { status: "CANCELLED" },
          });
        }
        break;
      }

      default:
        // Other events are acknowledged but ignored.
        break;
    }
  } catch (err) {
    console.error(`[stripe-webhook] handler error for ${event.type}:`, err);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
