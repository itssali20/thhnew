import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { stripe } from "@/lib/stripe";
import { fulfillOrder } from "@/lib/fulfillment";
import { clearGuestCart } from "@/lib/guest-cart";
import { returnEligibility, RETURN_STATUS_META, RESOLUTION_LABEL, RETURN_WINDOW_DAYS, trackingUrl } from "@/lib/returns";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import VipBadge from "@/components/loyalty/VipBadge";

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export const metadata: Metadata = { title: "Your Order, THH Living" };

const STEPS = ["Confirmed", "Preparing", "Shipped", "Delivered"];

// Map the DB status enum → progress index on the 4-step tracker.
// "Shipped" is only ever reached once the warehouse assigns a real tracking number.
const STEP_INDEX: Record<string, number> = {
  PENDING: 0,
  PAID: 0,
  SENT_TO_WAREHOUSE: 1,
  IN_PRODUCTION: 1,
  DISPATCHED: 2,
  DELIVERED: 3,
};

interface Props {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ payment_intent?: string }>;
}

export default async function OrderPage({ params, searchParams }: Props) {
  const { orderNumber } = await params;
  const { payment_intent } = await searchParams;

  let order = await db.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });

  if (!order) notFound();

  // Captured before fulfillOrder runs, fulfillOrder links a guest order to a
  // (possibly brand-new) account, so order.userId below may no longer be null
  // even though this was placed as a guest.
  const wasGuestOrder = !order.userId;

  // Fallback fulfillment: if we landed here with a payment_intent id and the
  // order is still PENDING (webhook hasn't landed, e.g. local dev without the
  // Stripe CLI), verify the PaymentIntent directly and finalize it. fulfillOrder
  // is idempotent, so this never double-charges or double-emails.
  if (order.status === "PENDING" && payment_intent && stripe) {
    try {
      const intent = await stripe.paymentIntents.retrieve(payment_intent);
      if (intent.status === "succeeded" && intent.metadata?.orderNumber === orderNumber) {
        await fulfillOrder(orderNumber, intent.id);
        order = await db.order.findUnique({
          where: { orderNumber },
          include: { items: true },
        });
        if (!order) notFound();
      }
    } catch (err) {
      console.error("[order-page] payment intent reconciliation failed:", err);
    }
  }

  // Clear guest cart cookie once payment is confirmed.
  if (payment_intent && order && order.status !== "PENDING" && wasGuestOrder) {
    await clearGuestCart();
  }

  if (!order) notFound();

  const cancelled = order.status === "CANCELLED";
  const pending = order.status === "PENDING";
  const stepIndex = STEP_INDEX[order.status] ?? 0;

  // Membership recognition on the confirmation.
  const loyalty = order.userId
    ? await db.loyaltyAccount.findUnique({
        where: { userId: order.userId },
        select: { tier: true },
      })
    : null;

  // Returns & exchanges, eligibility is measured from the delivery date.
  const eligibility = returnEligibility(order);
  const existingReturns = await db.returnRequest.findMany({
    where: { orderId: order.id },
    orderBy: { createdAt: "desc" },
    select: { returnNumber: true, status: true, resolution: true, createdAt: true },
  });

  return (
    <>
      <Header />
      <main className="bg-night pt-27.5 lg:pt-30 text-warm-white min-h-screen">
        <section className="px-6 lg:px-14 py-16 lg:py-24">
          <div className="max-w-205 mx-auto">
            {/* Confirmation header */}
            <div className="text-center mb-14">
              <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-6">
                {cancelled ? "Order Canceled" : pending ? "Awaiting Payment" : "Thank You"}
              </p>
              <h1 className="font-serif text-4xl lg:text-[52px] font-light leading-tight tracking-tight mb-5">
                Order {order.orderNumber}
              </h1>
              <p className="text-[13px] font-light text-warm-muted">
                Placed{" "}
                {order.createdAt.toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
                {pending
                  ? " · Payment is still being confirmed."
                  : ` · A confirmation was sent to ${order.email}`}
              </p>
              {order.paymentMethod === "cod" && !cancelled && (
                <div className="mt-5 inline-flex items-center gap-2 border border-gold-soft/40 bg-gold-soft/5 px-4 py-2 text-[11px] tracking-[0.16em] uppercase font-light text-gold-soft">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="6" width="20" height="12" rx="2" />
                    <circle cx="12" cy="12" r="2.5" />
                  </svg>
                  Cash on Delivery · Pay {formatPrice(Number(order.total) - Number(order.storeCreditUsed))} at your door
                </div>
              )}
              {loyalty && !cancelled && (
                <div className="mt-6 flex items-center justify-center gap-3">
                  <VipBadge tier={loyalty.tier} size="sm" />
                  <Link
                    href="/account"
                    className="text-[11px] tracking-[0.2em] uppercase font-light text-warm-muted hover:text-gold-soft transition-colors"
                  >
                    View rewards →
                  </Link>
                </div>
              )}
            </div>

            {/* Status tracker */}
            {!cancelled && (
              <div className="border border-hairline bg-night-soft p-7 lg:p-10 mb-10">
                <div className="relative">
                  <div className="absolute top-1.75 left-0 right-0 h-px bg-hairline" />
                  <div
                    className="absolute top-1.75 left-0 h-px bg-gold-soft transition-all"
                    style={{ width: `${(stepIndex / (STEPS.length - 1)) * 100}%` }}
                  />
                  <div className="relative flex justify-between">
                    {STEPS.map((label, i) => (
                      <div key={label} className="flex flex-col items-center gap-3 text-center">
                        <span
                          className={`w-3.5 h-3.5 rounded-full border ${
                            i <= stepIndex ? "bg-gold-soft border-gold-soft" : "bg-night border-warm-dim"
                          }`}
                        />
                        <span
                          className={`text-[11px] tracking-[0.24em] uppercase font-light max-w-16 leading-tight ${
                            i <= stepIndex ? "text-warm-white" : "text-warm-dim"
                          }`}
                        >
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tracking */}
            {!cancelled && order.trackingNumber && (
              <div className="border border-hairline bg-night-soft p-6 lg:p-7 mb-10 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted mb-1.5">
                    {order.shippingCarrier ?? "UPS"} Tracking
                  </p>
                  <p className="text-[14px] font-mono text-warm-white tracking-[0.08em]">{order.trackingNumber}</p>
                </div>
                <a
                  href={trackingUrl(order.trackingNumber, order.shippingCarrier ?? "UPS")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-warm-white/30 text-warm-white text-[11px] tracking-[0.2em] uppercase font-light px-6 py-3 hover:bg-warm-white hover:text-night transition-all"
                >
                  Track Shipment →
                </a>
              </div>
            )}

            {/* Items */}
            <div className="border border-hairline bg-night-soft p-7 lg:p-9 mb-8">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h2 className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted">
                  Items
                </h2>
                {!pending && !cancelled && (
                  <Link
                    href={`/order/${order.orderNumber}/invoice`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.16em] uppercase font-light text-gold-soft hover:text-warm-white transition-colors"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2h9l5 5v15H6z" /><path d="M15 2v5h5M9 13h6M9 17h6" /></svg>
                    View Invoice →
                  </Link>
                )}
              </div>
              <div className="space-y-5">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-4">
                    <div className="relative w-15 h-15 bg-night-card shrink-0 overflow-hidden">
                      <Image src={item.image} alt={item.name} fill className="object-cover" sizes="60px" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-light text-warm-white leading-snug">{item.name}</p>
                      <p className="text-[10px] font-light text-warm-dim mt-1">
                        {item.finish ? `${item.finish} · ` : ""}Qty {item.quantity}
                      </p>
                    </div>
                    <p className="text-[13px] font-light text-gold-soft shrink-0">
                      {formatPrice(Number(item.unitPrice) * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-hairline mt-7 pt-5 space-y-3">
                <Row label="Subtotal" value={formatPrice(Number(order.subtotal))} />
                {Number(order.discount) > 0 && (
                  <Row
                    label={order.couponCode ? `Discount (${order.couponCode})` : "Discount"}
                    value={`−${formatPrice(Number(order.discount))}`}
                    accent
                  />
                )}
                <Row label="Shipping" value={Number(order.shipping) === 0 ? "Free" : formatPrice(Number(order.shipping))} />
                <Row label="Tax" value={formatPrice(Number(order.tax))} />
                {Number(order.storeCreditUsed) > 0 && (
                  <Row
                    label="Store Credit"
                    value={`−${formatPrice(Number(order.storeCreditUsed))}`}
                    accent
                  />
                )}
                <div className="flex justify-between pt-3 border-t border-hairline">
                  <span className="text-[13px] font-light text-warm-white">
                    {Number(order.storeCreditUsed) > 0 ? "Total Paid" : "Total"}
                  </span>
                  <span className="text-[15px] font-light text-gold-soft">
                    {formatPrice(Number(order.total) - Number(order.storeCreditUsed))}
                  </span>
                </div>
              </div>
            </div>

            {/* Shipping address */}
            <div className="border border-hairline bg-night-soft p-7 lg:p-9 mb-12">
              <h2 className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted mb-5">
                Shipping To
              </h2>
              <p className="text-[13px] font-light text-warm-white leading-[1.9]">
                {order.fullName}
                <br />
                {order.line1}
                {order.line2 ? <>, {order.line2}</> : null}
                <br />
                {order.city}{order.state ? <>, {order.state}</> : null} {order.postalCode}
                <br />
                {order.country}
              </p>
            </div>

            {/* Returns & Exchanges */}
            {!cancelled && !pending && (
              <div className="border border-hairline bg-night-soft p-7 lg:p-9 mb-12">
                <div className="flex items-center justify-between gap-4 mb-5">
                  <h2 className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted">
                    Returns &amp; Exchanges
                  </h2>
                  {eligibility.delivered && eligibility.deadline && (
                    <span className="text-[11px] font-light text-warm-dim">
                      {eligibility.eligible
                        ? `Eligible until ${fmtDate(eligibility.deadline)}`
                        : "Window closed"}
                    </span>
                  )}
                </div>

                {existingReturns.length > 0 && (
                  <div className="mb-6 space-y-2">
                    {existingReturns.map((r) => (
                      <Link
                        key={r.returnNumber}
                        href={`/account/returns/${r.returnNumber}`}
                        className="flex items-center justify-between gap-4 border border-hairline bg-night px-4 py-3 hover:border-gold-soft/40 transition-colors"
                      >
                        <span className="text-[13px] font-light text-warm-white">
                          {r.returnNumber}
                          <span className="text-warm-dim"> · {RESOLUTION_LABEL[r.resolution]}</span>
                        </span>
                        <span className="text-[10px] tracking-[0.18em] uppercase font-semibold text-gold-soft">
                          {RETURN_STATUS_META[r.status].label}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                {eligibility.eligible ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <Link
                      href={`/account/returns/new?order=${order.orderNumber}`}
                      className="inline-flex justify-center bg-warm-white text-night text-[11px] tracking-[0.2em] uppercase font-semibold px-8 py-4 hover:bg-gold-soft transition-colors"
                    >
                      Return or Replace Items
                    </Link>
                    <p className="text-[12px] font-light text-warm-dim leading-relaxed">
                      {RETURN_WINDOW_DAYS}-day window from delivery · prepaid UPS label ·
                      refund, replacement or store credit.
                    </p>
                  </div>
                ) : (
                  <p className="text-[12px] font-light text-warm-dim leading-relaxed">
                    {eligibility.reason}
                  </p>
                )}
              </div>
            )}

            <div className="text-center">
              <Link
                href="/collections"
                className="inline-block border border-warm-white/30 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-10 py-4 hover:bg-warm-white hover:text-night transition-all"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-[12px] font-light text-warm-muted">{label}</span>
      <span className={`text-[12px] font-light ${accent ? "text-gold-soft" : "text-warm-white"}`}>
        {value}
      </span>
    </div>
  );
}
