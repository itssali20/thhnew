"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import type { CartLine } from "@/lib/cart";
import { computeTotals } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";
import { applyCoupon } from "@/actions/coupons";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import { shippingLabel } from "@/lib/pricing";
import GiftWithPurchaseBanner from "@/components/cart/GiftWithPurchaseBanner";
import VipBadge from "@/components/loyalty/VipBadge";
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
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_440px] gap-8 lg:gap-10 xl:gap-16 items-start">
      {/* Form. order-2 below lg so the summary (order-1) shows above it on
          mobile/tablet, matching how most checkouts surface the total first
          on narrower screens, side by side again from lg up. */}
      <div className="order-2 lg:order-1">
        {isGuest && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border border-line-light bg-white px-5 py-4 mb-8 text-[12px] font-light text-ink-muted">
            <span>Have an account?</span>
            <Link
              href="/login?callbackUrl=/checkout"
              className="text-gold-ink hover:text-ink transition-colors underline underline-offset-2"
            >
              Sign in
            </Link>
            <span>for faster checkout and to earn loyalty points on this order.</span>
          </div>
        )}
        <CheckoutForm
          defaultEmail={defaultEmail}
          couponCode={coupon?.code}
          applyStoreCredit={creditEnabled}
        />
      </div>

      {/* Summary */}
      <aside className="order-1 lg:order-2 lg:sticky lg:top-8 border border-line-light bg-white rounded-2xl p-6 lg:p-8 shadow-[0_10px_40px_rgba(40,30,15,0.08)]">
        <div className="flex items-center justify-between mb-7">
          <h2 className="text-[13px] font-light text-ink tracking-wide">
            Order Summary
          </h2>
          {tier && <VipBadge tier={tier} size="sm" showMetal={false} />}
        </div>

        <div className="space-y-5 mb-6">
          {lines.map((line) => (
            <div key={line.id} className="flex items-start gap-4">
              <div className="relative w-[56px] h-[56px] bg-ivory-soft flex-shrink-0 overflow-hidden">
                <Image src={line.image} alt={line.name} fill className="object-cover" sizes="56px" />
                <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-gold-ink text-white text-[10px] font-medium flex items-center justify-center">
                  {line.quantity}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] tracking-[0.04em] font-light text-ink leading-snug">
                  {line.name}
                </p>
                {line.finish && (
                  <p className="text-[10px] font-light text-ink-dim mt-0.5">{line.finish}</p>
                )}
              </div>
              <p className="text-[12px] font-light text-gold-ink flex-shrink-0">
                {formatPrice(line.lineTotal)}
              </p>
            </div>
          ))}
        </div>

        {/* Coupon */}
        <div className="border-t border-line-light pt-5 mb-2">
          <label className="text-[11px] tracking-[0.22em] uppercase font-light text-ink-muted block mb-2">
            Discount Code
          </label>
          {coupon ? (
            <div className="flex items-center justify-between border border-gold-ink/40 bg-gold-ink/5 px-4 py-3">
              <span className="text-[12px] font-light text-ink tracking-[0.06em]">
                {coupon.code}
                <span className="text-gold-ink ml-2">−{coupon.percentOff}%</span>
              </span>
              <button
                type="button"
                onClick={handleRemove}
                className="text-[11px] tracking-[0.22em] uppercase font-light text-ink-muted hover:text-ink transition-colors"
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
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
                className="flex-1 min-w-0 border border-line-light bg-transparent px-4 py-3 text-[12px] tracking-[0.06em] font-light text-ink placeholder:text-ink-dim focus:outline-none focus:border-gold-ink transition-colors uppercase"
              />
              <button
                type="button"
                onClick={handleApply}
                disabled={pending || !code.trim()}
                className="border border-ink/25 text-ink text-[11px] tracking-[0.22em] uppercase font-medium px-5 hover:bg-ink hover:text-ivory transition-all disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink"
              >
                {pending ? "…" : "Apply"}
              </button>
            </div>
          )}
          {error && <p className="text-[11px] font-light text-red-600 mt-2">{error}</p>}
        </div>

        {/* Store credit */}
        {hasCredit && (
          <div className="border-t border-line-light pt-5 mb-2">
            <label className="flex items-start gap-3 cursor-pointer group">
              <span className="relative flex items-center justify-center mt-0.5">
                <input
                  type="checkbox"
                  checked={useCredit}
                  onChange={(e) => setUseCredit(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="w-4.5 h-4.5 border border-ink/30 peer-checked:border-gold-ink peer-checked:bg-gold-ink transition-colors flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-3 h-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </span>
              </span>
              <span className="flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[11px] tracking-[0.22em] uppercase font-light text-ink-muted">
                    Apply Store Credit
                  </span>
                  <span className="text-[13px] font-light text-gold-ink">
                    {formatPrice(storeCredit)} available
                  </span>
                </span>
                <span className="block text-[11px] font-light text-ink-dim mt-1 leading-relaxed">
                  {creditEnabled
                    ? `−${formatPrice(totals.storeCredit)} applied to this order.`
                    : "Use your loyalty credit toward this purchase."}
                </span>
              </span>
            </label>
          </div>
        )}

        {gifts.length > 0 && (
          <div className="border-t border-line-light mt-5 pt-5">
            <GiftWithPurchaseBanner gifts={gifts} />
          </div>
        )}

        <div className="border-t border-line-light pt-5 space-y-3.5">
          <SummaryRow label="Subtotal" value={formatPrice(totals.subtotal)} />
          {totals.discount > 0 && (
            <SummaryRow
              label={
                tradeApplies
                  ? `Trade Discount (${tradeDiscount}%)`
                  : `Discount${coupon ? ` (${coupon.code})` : ""}`
              }
              value={`−${formatPrice(totals.discount)}`}
              accent
            />
          )}
          <SummaryRow
            label="Shipping"
            value={shippingLabel(totals.shipping)}
            accent={totals.shipping === 0}
          />
          <SummaryRow label="Estimated Tax" value={formatPrice(totals.tax)} />
          {totals.storeCredit > 0 && (
            <SummaryRow
              label="Store Credit"
              value={`−${formatPrice(totals.storeCredit)}`}
              accent
            />
          )}
          <div className="flex justify-between items-center pt-4 border-t border-line-light">
            <span className="text-[11px] tracking-[0.14em] uppercase font-light text-ink">
              {totals.storeCredit > 0 ? "Total Due" : "Total"}
            </span>
            <span className="text-[15px] font-light text-gold-ink">
              USD {formatPrice(totals.amountDue)}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-[11px] tracking-[0.24em] uppercase font-light text-ink-muted">{label}</span>
      <span className={`text-[12px] font-light ${accent ? "text-gold-ink" : "text-ink"}`}>
        {value}
      </span>
    </div>
  );
}
