"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import type { CartLine } from "@/lib/cart";
import { computeTotals, shippingLabel } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";
import { applyCoupon } from "@/actions/coupons";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import GiftWithPurchaseBanner from "@/components/cart/GiftWithPurchaseBanner";
import VipBadge from "@/components/loyalty/VipBadge";
import { fieldLabel } from "@/components/ui/form-styles";
import type { VipTier } from "@prisma/client";
import type { GiftWithPurchase } from "@/lib/gift-with-purchase";

type AppliedCoupon = { code: string; percentOff: number };

export default function CheckoutClient({
  lines,
  defaultEmail,
  isGuest = false,
  storeCredit = 0,
  tradeDiscount = 0,
  tier = null,
  gifts = [],
}: {
  lines: CartLine[];
  defaultEmail?: string;
  isGuest?: boolean;
  storeCredit?: number;
  tradeDiscount?: number;
  tier?: VipTier | null;
  gifts?: GiftWithPurchase[];
}) {
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [useCredit, setUseCredit] = useState(true);
  const [pending, startTransition] = useTransition();

  const hasCredit = storeCredit > 0;
  const creditEnabled = hasCredit && useCredit;

  // Trade members get an automatic discount; never stacked on a coupon, the
  // better single rate wins (mirrors the server in placeOrder).
  const couponPercent = coupon?.percentOff ?? 0;
  const effectivePercent = Math.max(couponPercent, tradeDiscount);
  const tradeApplies = tradeDiscount > 0 && tradeDiscount >= couponPercent;

  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const nonEligibleSubtotal = lines.reduce(
    (sum, l) => sum + (l.freeShippingEligible ? 0 : l.lineTotal),
    0
  );
  const totals = computeTotals(
    subtotal,
    effectivePercent,
    creditEnabled ? storeCredit : 0,
    nonEligibleSubtotal
  );

  function handleApply() {
    const value = code.trim();
    if (!value) return;
    setError(null);
    startTransition(async () => {
      const res = await applyCoupon(value);
      if (!res.ok) {
        setCoupon(null);
        setError(res.error);
      } else {
        setCoupon({ code: res.code, percentOff: res.percentOff });
        setCode(res.code);
      }
    });
  }

  function handleRemove() {
    setCoupon(null);
    setCode("");
    setError(null);
  }

  return (
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-12">
      <div className="order-2 flex flex-col gap-3 lg:order-1 lg:col-span-7">
        {isGuest && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white px-6 py-4 ring-1 ring-ink/6">
            <p className="text-[14px] text-ink-muted">
              <span className="text-ink">Have an account?</span> Sign in for faster checkout and loyalty points on
              this order.
            </p>
            <Link
              href="/login?callbackUrl=/checkout"
              className="inline-flex h-10 items-center rounded-full px-5 text-[11px] font-semibold uppercase tracking-[0.16em] ring-1 ring-ink/20 transition-colors hover:bg-ink hover:text-warm-white"
            >
              Sign in
            </Link>
          </div>
        )}
        <CheckoutForm defaultEmail={defaultEmail} couponCode={coupon?.code} applyStoreCredit={creditEnabled} />
      </div>

      <aside
        aria-labelledby="checkout-summary-title"
        className="order-1 rounded-[28px] bg-white p-6 ring-1 ring-ink/6 sm:p-8 lg:sticky lg:top-6 lg:order-2 lg:col-span-5 lg:p-10"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="checkout-summary-title" className="font-serif text-[26px] leading-tight">
            Summary
          </h2>
          {tier && <VipBadge tier={tier} size="sm" showMetal={false} />}
        </div>

        <ul className="mt-6 space-y-3">
          {lines.map((line) => (
            <li key={line.id} className="flex items-center gap-4">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-ivory-soft ring-1 ring-line-light">
                <Image src={line.image} alt={line.name} fill className="object-cover" sizes="64px" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-[16px] leading-snug text-ink">{line.name}</p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-dim">
                  {[line.finish, `Qty ${line.quantity}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <p className="shrink-0 text-[14px] text-ink">{formatPrice(line.lineTotal)}</p>
            </li>
          ))}
        </ul>

        <div className="mt-7 border-t border-line-light pt-6">
          <label htmlFor="coupon-code" className={fieldLabel}>
            Discount code
          </label>
          {coupon ? (
            <div className="mt-2.5 flex items-center justify-between gap-3 rounded-full bg-gold-bright/15 py-2 pl-5 pr-2 ring-1 ring-gold-ink/30">
              <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-ink">
                {coupon.code}
                <span className="ml-2 text-gold-ink">−{coupon.percentOff}%</span>
              </span>
              <button
                type="button"
                onClick={handleRemove}
                className="rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted transition-colors hover:bg-white hover:text-ink"
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="mt-2.5 flex items-center gap-2 rounded-full bg-ivory-soft p-1.5 ring-1 ring-line-light transition focus-within:bg-white focus-within:ring-2 focus-within:ring-ink">
              <input
                id="coupon-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleApply();
                  }
                }}
                placeholder="Enter code"
                className="min-w-0 flex-1 bg-transparent pl-4 text-[14px] uppercase tracking-[0.08em] text-ink outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-dim"
              />
              <button
                type="button"
                onClick={handleApply}
                disabled={pending || !code.trim()}
                className="h-10 shrink-0 rounded-full bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-warm-white transition-colors hover:bg-gold-ink disabled:bg-ink/25"
              >
                {pending ? "…" : "Apply"}
              </button>
            </div>
          )}
          {error && (
            <p role="alert" className="mt-2 pl-4 text-[13px] text-rose-700">
              {error}
            </p>
          )}
        </div>

        {hasCredit && (
          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl bg-ivory-soft px-5 py-4 ring-1 ring-line-light">
            <input
              type="checkbox"
              checked={useCredit}
              onChange={(e) => setUseCredit(e.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md ring-1 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ink ${
                useCredit ? "bg-gold-ink text-white ring-gold-ink" : "bg-white ring-ink/25"
              }`}
            >
              {useCredit && (
                <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              )}
            </span>
            <span className="flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-ink">Apply store credit</span>
                <span className="text-[13px] text-gold-ink">{formatPrice(storeCredit)} available</span>
              </span>
              <span className="mt-1 block text-[12px] leading-relaxed text-ink-dim">
                {creditEnabled
                  ? `−${formatPrice(totals.storeCredit)} applied to this order.`
                  : "Use your loyalty credit toward this purchase."}
              </span>
            </span>
          </label>
        )}

        {gifts.length > 0 && (
          <div className="mt-6">
            <GiftWithPurchaseBanner gifts={gifts} />
          </div>
        )}

        <dl className="mt-7 space-y-3.5 border-t border-line-light pt-6">
          <SummaryRow label="Subtotal" value={formatPrice(totals.subtotal)} />
          {totals.discount > 0 && (
            <SummaryRow
              label={
                tradeApplies ? `Trade discount (${tradeDiscount}%)` : `Discount${coupon ? ` (${coupon.code})` : ""}`
              }
              value={`−${formatPrice(totals.discount)}`}
              gold
            />
          )}
          <SummaryRow label="Shipping" value={shippingLabel(totals.shipping)} gold={totals.shipping === 0} />
          <SummaryRow label="Estimated tax" value={formatPrice(totals.tax)} />
          {totals.storeCredit > 0 && (
            <SummaryRow label="Store credit" value={`−${formatPrice(totals.storeCredit)}`} gold />
          )}
        </dl>
        <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-line-light pt-6">
          <span className="text-[13px] font-semibold uppercase tracking-[0.16em]">
            {totals.storeCredit > 0 ? "Total due" : "Total"}
          </span>
          <span className="font-serif text-[34px] leading-none">
            <span className="mr-2 font-sans text-[11px] font-semibold tracking-[0.16em] text-ink-dim">USD</span>
            {formatPrice(totals.amountDue)}
          </span>
        </div>
      </aside>
    </div>
  );
}

function SummaryRow({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className="flex justify-between gap-4 text-[14px]">
      <dt className="text-ink-muted">{label}</dt>
      <dd className={gold ? "font-medium text-gold-ink" : "text-ink"}>{value}</dd>
    </div>
  );
}
