import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { stripe } from "@/lib/stripe";
import { fulfillOrder } from "@/lib/fulfillment";
import { clearGuestCart } from "@/lib/guest-cart";
import { ORDER_STEPS, orderStepIndex } from "@/lib/order-progress";
import { returnEligibility, RETURN_STATUS_META, RESOLUTION_LABEL, RETURN_WINDOW_DAYS, trackingUrl } from "@/lib/returns";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import VipBadge from "@/components/loyalty/VipBadge";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink, { PillArrow, pillClass } from "@/components/ui/PillLink";

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export const metadata: Metadata = { title: "Your Order, THH Living" };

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
  const stepIndex = orderStepIndex(order.status);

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

  const firstName = order.fullName.trim().split(/\s+/)[0];
  const amountPaid = Number(order.total) - Number(order.storeCreditUsed);
  const status = cancelled
    ? { eyebrow: "Order canceled", title: <>This order was <em>canceled.</em></> }
    : pending
      ? { eyebrow: "Awaiting payment", title: <>Almost <em>there.</em></> }
      : { eyebrow: "Order confirmed", title: <>Thank you{firstName ? `, ${firstName}` : ""}. <em>It&apos;s yours.</em></> };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-ivory text-ink">
        <section className="bg-night px-3 pb-3 pt-28 text-warm-white sm:px-4 lg:pt-31">
          <div className="relative isolate mx-auto max-w-400 overflow-hidden rounded-3xl bg-night-card p-6 sm:p-9 lg:p-12">
            <div aria-hidden className="absolute -right-24 -top-24 -z-10 size-120 rounded-full bg-gold-bright/10 blur-3xl" />

            <p className="animate-rise inline-flex items-center gap-2.5 rounded-full border border-warm-white/20 bg-night/30 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-warm-white/85">
              <span aria-hidden className="size-1.5 rounded-full bg-gold-bright shadow-[0_0_10px_2px_rgba(203,170,114,0.8)]" />
              {status.eyebrow}
            </p>
            <h1 className="animate-rise mt-6 max-w-4xl font-serif text-[clamp(2.4rem,4.6vw,4.5rem)] font-normal leading-[1] tracking-[-0.025em] [animation-delay:120ms] [&_em]:text-[#ead7b1]">
              {status.title}
            </h1>
            <p className="animate-rise mt-5 max-w-2xl text-[15px] font-light leading-[1.7] text-warm-white/75 [animation-delay:240ms]">
              Order <span className="font-medium text-warm-white">{order.orderNumber}</span> · placed {fmtDate(order.createdAt)}
              {pending ? ". Payment is still being confirmed." : `. A confirmation is on its way to ${order.email}.`}
            </p>

            {(order.paymentMethod === "cod" || loyalty) && !cancelled && (
              <div className="animate-rise mt-7 flex flex-wrap items-center gap-3 [animation-delay:320ms]">
                {order.paymentMethod === "cod" && (
                  <span className="inline-flex items-center gap-2 rounded-full bg-gold-bright/15 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-bright">
                    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <rect x="2" y="6" width="20" height="12" rx="2" />
                      <circle cx="12" cy="12" r="2.5" />
                    </svg>
                    Cash on delivery · pay {formatPrice(amountPaid)} at your door
                  </span>
                )}
                {loyalty && (
                  <Link
                    href="/account"
                    className="inline-flex items-center gap-3 rounded-full border border-warm-white/15 py-1.5 pl-1.5 pr-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-warm-white/80 transition-colors hover:border-gold-bright hover:text-gold-bright"
                  >
                    <VipBadge tier={loyalty.tier} size="sm" />
                    View rewards
                  </Link>
                )}
              </div>
            )}

            {!cancelled && (
              <ol aria-label="Order progress" className="mt-12 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 lg:mt-16">
                {ORDER_STEPS.map((step, i) => {
                  const done = i <= stepIndex;
                  return (
                    <li key={step.label} aria-current={i === stepIndex ? "step" : undefined}>
                      <span aria-hidden className={`block h-1 rounded-full ${done ? "bg-gold-bright" : "bg-warm-white/12"}`} />
                      <p className={`mt-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] ${done ? "text-warm-white" : "text-warm-white/40"}`}>
                        <span className={`size-1.5 rounded-full ${i === stepIndex ? "bg-gold-bright" : done ? "bg-warm-white/60" : "bg-warm-white/20"}`} />
                        {step.label}
                      </p>
                      <p className={`mt-2 text-[13px] font-light leading-relaxed ${done ? "text-warm-white/65" : "text-warm-white/30"}`}>
                        {step.detail}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>

        <section className="px-3 pb-20 pt-3 sm:px-4 lg:pb-28">
          <div className="mx-auto grid max-w-400 items-start gap-3 lg:grid-cols-12">
            <div className="rounded-[28px] bg-white p-6 ring-1 ring-ink/6 sm:p-8 lg:col-span-8 lg:p-10">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-serif text-[26px] leading-tight">Your pieces</h2>
                {!pending && !cancelled && (
                  <Link
                    href={`/order/${order.orderNumber}/invoice`}
                    target="_blank"
                    className="inline-flex h-10 items-center gap-2 rounded-full px-5 text-[11px] font-semibold uppercase tracking-[0.16em] ring-1 ring-ink/15 transition-colors hover:bg-ink hover:text-warm-white"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M6 2h9l5 5v15H6z" />
                      <path d="M15 2v5h5M9 13h6M9 17h6" />
                    </svg>
                    Invoice
                  </Link>
                )}
              </div>

              <ul className="mt-7 space-y-3">
                {order.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-4 rounded-3xl bg-ivory-soft/60 p-3 ring-1 ring-line-light sm:gap-5">
                    <div className="relative size-18 shrink-0 overflow-hidden rounded-2xl bg-white sm:size-24">
                      <Image src={item.image} alt={item.name} fill className="object-cover" sizes="96px" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-[17px] leading-snug sm:text-[19px]">{item.name}</p>
                      <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-dim">
                        {[item.finish, `Qty ${item.quantity}`].filter(Boolean).join(" · ")}
                      </p>
                      <p className="mt-2 text-[14px] sm:hidden">{formatPrice(Number(item.unitPrice) * item.quantity)}</p>
                    </div>
                    <p className="hidden shrink-0 pr-2 text-[15px] sm:block">{formatPrice(Number(item.unitPrice) * item.quantity)}</p>
                  </li>
                ))}
              </ul>

              <dl className="mt-8 space-y-3.5 border-t border-line-light pt-6">
                <Row label="Subtotal" value={formatPrice(Number(order.subtotal))} />
                {Number(order.discount) > 0 && (
                  <Row
                    label={order.couponCode ? `Discount (${order.couponCode})` : "Discount"}
                    value={`−${formatPrice(Number(order.discount))}`}
                    gold
                  />
                )}
                <Row
                  label="Shipping"
                  value={Number(order.shipping) === 0 ? "Free" : formatPrice(Number(order.shipping))}
                  gold={Number(order.shipping) === 0}
                />
                <Row label="Tax" value={formatPrice(Number(order.tax))} />
                {Number(order.storeCreditUsed) > 0 && (
                  <Row label="Store credit" value={`−${formatPrice(Number(order.storeCreditUsed))}`} gold />
                )}
              </dl>
              <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-line-light pt-6">
                <span className="text-[13px] font-semibold uppercase tracking-[0.16em]">
                  {Number(order.storeCreditUsed) > 0 ? "Total paid" : "Total"}
                </span>
                <span className="font-serif text-[34px] leading-none">{formatPrice(amountPaid)}</span>
              </div>
            </div>

            <div className="grid gap-3 lg:sticky lg:top-28 lg:col-span-4">
              {!cancelled && order.trackingNumber && (
                <div className="rounded-[28px] bg-gold-bright p-7 text-ink lg:p-8">
                  <Eyebrow tone="ink">{order.shippingCarrier ?? "UPS"} tracking</Eyebrow>
                  <p className="mt-5 break-all font-mono text-[17px] tracking-[0.06em]">{order.trackingNumber}</p>
                  <a
                    href={trackingUrl(order.trackingNumber, order.shippingCarrier ?? "UPS")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={pillClass("dark", "mt-6 w-full justify-between")}
                  >
                    Track shipment
                    <PillArrow variant="dark" />
                  </a>
                </div>
              )}

              <div className="rounded-[28px] bg-white p-7 ring-1 ring-ink/6 lg:p-8">
                <Eyebrow tone="light">Shipping to</Eyebrow>
                <address className="mt-5 text-[15px] not-italic leading-[1.8] text-ink-muted">
                  <span className="font-serif text-[20px] text-ink">{order.fullName}</span>
                  <br />
                  {order.line1}
                  {order.line2 ? <>, {order.line2}</> : null}
                  <br />
                  {order.city}
                  {order.state ? <>, {order.state}</> : null} {order.postalCode}
                  <br />
                  {order.country}
                </address>
              </div>

              {!cancelled && !pending && (
                <div className="rounded-[28px] bg-night p-7 text-warm-white lg:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Eyebrow>Returns &amp; exchanges</Eyebrow>
                    {eligibility.delivered && eligibility.deadline && (
                      <span className="text-[12px] font-light text-warm-white/55">
                        {eligibility.eligible ? `Until ${fmtDate(eligibility.deadline)}` : "Window closed"}
                      </span>
                    )}
                  </div>

                  {existingReturns.length > 0 && (
                    <ul className="mt-6 space-y-2">
                      {existingReturns.map((r) => (
                        <li key={r.returnNumber}>
                          <Link
                            href={`/account/returns/${r.returnNumber}`}
                            className="flex items-center justify-between gap-4 rounded-2xl border border-warm-white/10 px-4 py-3 transition-colors hover:border-gold-bright/50"
                          >
                            <span className="text-[13px] font-light">
                              {r.returnNumber}
                              <span className="text-warm-white/50"> · {RESOLUTION_LABEL[r.resolution]}</span>
                            </span>
                            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-bright">
                              {RETURN_STATUS_META[r.status].label}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}

                  {eligibility.eligible ? (
                    <>
                      <p className="mt-5 text-[14px] font-light leading-relaxed text-warm-muted">
                        {RETURN_WINDOW_DAYS}-day window from delivery, a prepaid UPS label, and your choice of refund,
                        replacement or store credit.
                      </p>
                      <PillLink href={`/account/returns/new?order=${order.orderNumber}`} className="mt-6 w-full justify-between">
                        Return or replace
                      </PillLink>
                    </>
                  ) : (
                    <p className="mt-5 text-[14px] font-light leading-relaxed text-warm-muted">{eligibility.reason}</p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <PillLink href="/collections" variant="dark">
                  Continue shopping
                </PillLink>
                <PillLink href="/contact" variant="outline-dark">
                  Need help?
                </PillLink>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function Row({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className="flex justify-between gap-4 text-[14px]">
      <dt className="text-ink-muted">{label}</dt>
      <dd className={gold ? "font-medium text-gold-ink" : "text-ink"}>{value}</dd>
    </div>
  );
}
