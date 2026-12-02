"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { placeOrder, type CheckoutState } from "@/actions/orders";
import { checkShippingAddress } from "@/actions/address-validation";
import type { StandardizedAddress } from "@/lib/shipping/ups-address-validation";
import StripePaymentPanel from "@/components/checkout/StripePaymentPanel";

const fieldCls =
  "w-full border-b border-line-light bg-transparent py-2.5 text-[12px] font-light text-ink placeholder:text-ink-dim focus:outline-none focus:border-gold-ink transition-colors duration-200";
const labelCls =
  "text-[11px] tracking-[0.22em] uppercase font-light text-ink-muted block mb-2";
/** Matches the Order Summary card, so every step in the checkout reads as one system. */
const sectionCls =
  "border border-line-light bg-white rounded-2xl p-6 lg:p-8 shadow-[0_10px_40px_rgba(40,30,15,0.08)]";

/** Numbered step badge for a section heading, e.g. Amazon-style "1 Shipping address". */
function StepHeading({ step, children }: { step: number; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-[13px] font-light text-ink tracking-wide">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-ivory text-[11px] font-semibold">
        {step}
      </span>
      {children}
    </h2>
  );
}

/** Recognizable payment-brand marks, kept minimal/monochrome-leaning to sit quietly in the editorial palette. */
function VisaMark() {
  return (
    <svg viewBox="0 0 48 20" className="h-[15px] w-auto" aria-label="Visa">
      <text x="0" y="16" fontFamily="Georgia, 'Times New Roman', serif" fontStyle="italic" fontWeight="700" fontSize="18" letterSpacing="-0.5" fill="#1A1F71">
        VISA
      </text>
    </svg>
  );
}

function MastercardMark() {
  // The universally recognized overlapping-circles mark, no wordmark needed.
  return (
    <svg viewBox="0 0 34 20" className="h-[15px] w-auto" aria-label="Mastercard">
      <circle cx="13" cy="10" r="7" fill="#EB001B" />
      <circle cx="21" cy="10" r="7" fill="#F79E1B" fillOpacity="0.9" />
    </svg>
  );
}

function AmexMark() {
  return (
    <svg viewBox="0 0 40 20" className="h-[15px] w-auto" aria-label="American Express">
      <rect width="40" height="20" rx="3" fill="#006FCF" />
      <text x="20" y="14.5" textAnchor="middle" fontFamily="'Segoe UI', Helvetica, Arial, sans-serif" fontWeight="700" fontSize="9.5" letterSpacing="0.5" fill="#fff">
        AMEX
      </text>
    </svg>
  );
}

function DiscoverMark() {
  return (
    <svg viewBox="0 0 78 20" className="h-[15px] w-auto" aria-label="Discover">
      <text x="0" y="16" fontFamily="Georgia, 'Times New Roman', serif" fontStyle="italic" fontWeight="700" fontSize="15" fill="#1A1A1A">
        Discover
      </text>
      <circle cx="74" cy="14.5" r="4" fill="#FF6000" />
    </svg>
  );
}

function KlarnaMark() {
  return (
    <svg viewBox="0 0 56 20" className="h-[15px] w-auto" aria-label="Klarna">
      <rect width="56" height="20" rx="4" fill="#FFB3C7" />
      <text x="28" y="14.5" textAnchor="middle" fontFamily="'Segoe UI', Helvetica, Arial, sans-serif" fontWeight="700" fontSize="11" fill="#0A0A0A">
        Klarna
      </text>
    </svg>
  );
}

function ZipMark() {
  return (
    <svg viewBox="0 0 40 20" className="h-[15px] w-auto" aria-label="Zip">
      <rect width="40" height="20" rx="4" fill="#0A0A0A" />
      <text x="20" y="14.5" textAnchor="middle" fontFamily="'Segoe UI', Helvetica, Arial, sans-serif" fontWeight="800" fontSize="12" fontStyle="italic" fill="#B5A8FF">
        zip
      </text>
    </svg>
  );
}

function AffirmMark() {
  return (
    <svg viewBox="0 0 56 20" className="h-[15px] w-auto" aria-label="Affirm">
      <rect width="56" height="20" rx="4" fill="#4A4AF4" />
      <text x="28" y="14.5" textAnchor="middle" fontFamily="'Segoe UI', Helvetica, Arial, sans-serif" fontWeight="700" fontSize="11" fill="#fff">
        affirm
      </text>
    </svg>
  );
}

export default function CheckoutForm({
  defaultEmail,
  couponCode,
  applyStoreCredit = false,
}: {
  defaultEmail?: string;
  couponCode?: string;
  applyStoreCredit?: boolean;
}) {
  const [state, formAction, pending] = useActionState<CheckoutState, FormData>(
    placeOrder,
    undefined
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const cityRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef<HTMLInputElement>(null);
  const postalRef = useRef<HTMLInputElement>(null);
  const countryRef = useRef<HTMLInputElement>(null);
  const line2Ref = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const skipAddressCheckRef = useRef(false);
  const [suggestion, setSuggestion] = useState<StandardizedAddress | null>(null);
  const [checkingAddress, startAddressCheck] = useTransition();
  const [billingSame, setBillingSame] = useState(true);

  // Before the order is actually placed, run the typed address past UPS's
  // Address Validation API (USPS-backed) and offer the standardized version,
  // exactly like a real checkout, never blocking, only ever a one-click choice.
  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (skipAddressCheckRef.current) {
      skipAddressCheckRef.current = false;
      return;
    }
    e.preventDefault();
    setSuggestion(null);

    const input = {
      line1: inputRef.current?.value ?? "",
      line2: line2Ref.current?.value ?? "",
      city: cityRef.current?.value ?? "",
      state: stateRef.current?.value ?? "",
      postalCode: postalRef.current?.value ?? "",
    };

    startAddressCheck(async () => {
      const result = await checkShippingAddress(input);
      if (result.status === "suggested") {
        setSuggestion(result.suggested);
        return;
      }
      skipAddressCheckRef.current = true;
      formRef.current?.requestSubmit();
    });
  }

  function useSuggestedAddress() {
    if (!suggestion) return;
    if (inputRef.current) inputRef.current.value = suggestion.line1;
    if (line2Ref.current) line2Ref.current.value = suggestion.line2 ?? "";
    if (cityRef.current) cityRef.current.value = suggestion.city;
    if (stateRef.current) stateRef.current.value = suggestion.state;
    if (postalRef.current) postalRef.current.value = suggestion.postalCode;
    setSuggestion(null);
    skipAddressCheckRef.current = true;
    formRef.current?.requestSubmit();
  }

  function keepEnteredAddress() {
    setSuggestion(null);
    skipAddressCheckRef.current = true;
    formRef.current?.requestSubmit();
  }

  // Order created, card details entered right here, no redirect off-site.
  if (state?.clientSecret && state.orderNumber) {
    return (
      <div className={`${sectionCls} flex flex-col gap-6`}>
        <div className="flex items-center justify-between">
          <StepHeading step={4}>Payment Method</StepHeading>
          <a
            href="/checkout"
            className="text-[11px] tracking-[0.18em] uppercase font-light text-ink-dim hover:text-ink transition-colors"
          >
            ← Edit Order
          </a>
        </div>
        <div className="border border-line-light rounded-xl overflow-hidden bg-white">
          <StripePaymentPanel
            clientSecret={state.clientSecret}
            orderNumber={state.orderNumber}
            billing={state.billing}
          />
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={handleFormSubmit} className="flex flex-col gap-10">
      {couponCode && <input type="hidden" name="couponCode" value={couponCode} />}
      {applyStoreCredit && <input type="hidden" name="useStoreCredit" value="1" />}
      {state?.error && (
        <p className="text-[13px] font-normal text-red-600 border border-red-200 bg-red-50 rounded-lg px-4 py-3">
          {state.error}
        </p>
      )}

      {/* Contact */}
      <section className={sectionCls}>
        <div className="mb-6"><StepHeading step={1}>Contact Information</StepHeading></div>
        <div>
          <label htmlFor="email" className={labelCls}>Email Address</label>
          <input id="email" name="email" type="email" defaultValue={defaultEmail} required className={fieldCls} />
        </div>
      </section>

      {/* Shipping */}
      <section className={sectionCls}>
        <div className="mb-6"><StepHeading step={2}>Shipping Address</StepHeading></div>
        <div className="flex flex-col gap-6">
          <div>
            <label htmlFor="fullName" className={labelCls}>Full Name</label>
            <input id="fullName" name="fullName" type="text" required className={fieldCls} />
          </div>
          <div>
            <label htmlFor="line1" className={labelCls}>Address</label>
            <input
              ref={inputRef}
              id="line1"
              name="line1"
              type="text"
              autoComplete="address-line1"
              required
              className={fieldCls}
            />
          </div>
          <div>
            <label htmlFor="line2" className={labelCls}>Apartment, Suite (optional)</label>
            <input ref={line2Ref} id="line2" name="line2" type="text" className={fieldCls} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <label htmlFor="city" className={labelCls}>City</label>
              <input ref={cityRef} id="city" name="city" type="text" required className={fieldCls} />
            </div>
            <div>
              <label htmlFor="state" className={labelCls}>State / Province</label>
              <input ref={stateRef} id="state" name="state" type="text" required className={fieldCls} />
            </div>
            <div>
              <label htmlFor="postalCode" className={labelCls}>Postal Code</label>
              <input ref={postalRef} id="postalCode" name="postalCode" type="text" required className={fieldCls} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="country" className={labelCls}>Country</label>
              <input ref={countryRef} id="country" name="country" type="text" defaultValue="United States" required className={fieldCls} />
            </div>
            <div>
              <label htmlFor="phone" className={labelCls}>Phone (optional)</label>
              <input id="phone" name="phone" type="tel" className={fieldCls} />
            </div>
          </div>
        </div>
      </section>

      {/* Billing */}
      <section className={sectionCls}>
        <div className="mb-6"><StepHeading step={3}>Billing Address</StepHeading></div>

        <label className="flex items-center gap-3 cursor-pointer select-none mb-6 group">
          <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
            <input
              type="checkbox"
              checked={billingSame}
              onChange={(e) => setBillingSame(e.target.checked)}
              className="peer sr-only"
            />
            <span className="absolute inset-0 rounded-[5px] border border-line-light bg-white transition-colors duration-150 peer-checked:bg-ink peer-checked:border-ink" />
            <svg viewBox="0 0 24 24" className="relative w-3 h-3 text-ivory opacity-0 peer-checked:opacity-100 transition-opacity duration-150 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </span>
          <span className="text-[13px] font-light text-ink-muted group-hover:text-ink transition-colors">
            Billing address is the same as shipping address
          </span>
        </label>

        {billingSame && <input type="hidden" name="billingSameAsShipping" value="1" />}

        {!billingSame && (
          <div className="flex flex-col gap-6">
            <div>
              <label htmlFor="billingFullName" className={labelCls}>Full Name</label>
              <input id="billingFullName" name="billingFullName" type="text" required className={fieldCls} />
            </div>
            <div>
              <label htmlFor="billingLine1" className={labelCls}>Address</label>
              <input id="billingLine1" name="billingLine1" type="text" required className={fieldCls} />
            </div>
            <div>
              <label htmlFor="billingLine2" className={labelCls}>Apartment, Suite (optional)</label>
              <input id="billingLine2" name="billingLine2" type="text" className={fieldCls} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <label htmlFor="billingCity" className={labelCls}>City</label>
                <input id="billingCity" name="billingCity" type="text" required className={fieldCls} />
              </div>
              <div>
                <label htmlFor="billingState" className={labelCls}>State / Province</label>
                <input id="billingState" name="billingState" type="text" required className={fieldCls} />
              </div>
              <div>
                <label htmlFor="billingPostalCode" className={labelCls}>Postal Code</label>
                <input id="billingPostalCode" name="billingPostalCode" type="text" required className={fieldCls} />
              </div>
            </div>
            <div>
              <label htmlFor="billingCountry" className={labelCls}>Country</label>
              <input id="billingCountry" name="billingCountry" type="text" defaultValue="United States" required className={fieldCls} />
            </div>
          </div>
        )}
      </section>

      {/* Payment */}
      <section className={sectionCls}>
        <div className="mb-6"><StepHeading step={4}>Payment Method</StepHeading></div>

        {/* Accepted payment methods */}
        <div className="flex flex-wrap items-center gap-2.5 mb-4">
          {[VisaMark, MastercardMark, AmexMark, DiscoverMark, KlarnaMark, AffirmMark, ZipMark].map((Mark, i) => (
            <span
              key={i}
              className="flex items-center justify-center h-9 px-4 rounded-lg border border-line-light bg-white shadow-[0_2px_8px_rgba(40,30,15,0.05)]"
            >
              <Mark />
            </span>
          ))}
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-line-light bg-gradient-to-br from-white to-ivory-soft/60 px-5 py-4 text-[12px] font-light text-ink-muted leading-relaxed">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-ink/10 text-gold-ink">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="11" width="18" height="10" rx="2" />
              <path d="M7 11V7a5 5 0 0110 0v4" />
            </svg>
          </span>
          <span className="pt-1">
            <span className="text-ink font-medium">A secure payment panel</span> opens right
            here on this page. Pay by card, or buy now pay later. Your details never
            touch our servers.
          </span>
        </div>
      </section>

      {/* USPS-standardized address suggestion, via UPS's Address Validation API */}
      {suggestion && (
        <div className="border border-gold-ink/40 bg-gold-ink/5 rounded-lg p-5">
          <p className="text-[13px] font-medium text-ink mb-4">
            We found a more precise address
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
            <div>
              <p className="text-[10px] tracking-[0.18em] uppercase font-light text-ink-dim mb-1.5">You entered</p>
              <p className="text-[13px] font-light text-ink-muted leading-relaxed">
                {inputRef.current?.value}
                {line2Ref.current?.value ? ` ${line2Ref.current.value}` : ""}
                <br />
                {cityRef.current?.value}, {stateRef.current?.value} {postalRef.current?.value}
              </p>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.18em] uppercase font-light text-gold-ink mb-1.5">We suggest</p>
              <p className="text-[13px] font-medium text-ink leading-relaxed">
                {suggestion.line1}
                {suggestion.line2 ? ` ${suggestion.line2}` : ""}
                <br />
                {suggestion.city}, {suggestion.state} {suggestion.postalCode}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={useSuggestedAddress}
              className="bg-ink text-ivory text-[11px] tracking-[0.2em] uppercase font-semibold px-6 py-3 rounded-lg hover:bg-gold-ink transition-colors duration-300"
            >
              Use Suggested Address
            </button>
            <button
              type="button"
              onClick={keepEnteredAddress}
              className="text-[11px] tracking-[0.2em] uppercase font-light text-ink-muted hover:text-ink transition-colors px-6 py-3"
            >
              Keep As Entered
            </button>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={pending || checkingAddress || !!suggestion}
        className="w-full bg-ink text-ivory text-[11px] tracking-[0.24em] uppercase font-semibold py-5 rounded-lg hover:bg-gold-ink transition-colors duration-300 disabled:opacity-60"
      >
        {checkingAddress ? "Verifying Address…" : pending ? "Loading Payment…" : "Proceed to Payment"}
      </button>
    </form>
  );
}
