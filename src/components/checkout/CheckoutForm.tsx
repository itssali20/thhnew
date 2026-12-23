"use client";

import { useActionState, useRef, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { placeOrder, type CheckoutState } from "@/actions/orders";
import { checkShippingAddress } from "@/actions/address-validation";
import type { StandardizedAddress } from "@/lib/shipping/ups-address-validation";
import StripePaymentPanel from "@/components/checkout/StripePaymentPanel";
import { PillArrow, pillClass } from "@/components/ui/PillLink";
import { fieldInput, fieldLabel, formError } from "@/components/ui/form-styles";

const sectionCls = "rounded-[28px] bg-white p-6 ring-1 ring-ink/6 sm:p-8 lg:p-10";

function StepHeading({ step, children, aside }: { step: number; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-7 flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-4 font-serif text-[24px] font-light leading-tight text-ink lg:text-[28px]">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink font-sans text-[12px] font-semibold text-warm-white">
          {step}
        </span>
        {children}
      </h2>
      {aside}
    </div>
  );
}

function Field({
  id,
  label,
  className = "",
  ...input
}: { id: string; label: string; className?: string } & ComponentProps<"input">) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      <input id={id} name={id} className={fieldInput} {...input} />
    </div>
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
  const [entered, setEntered] = useState<StandardizedAddress | null>(null);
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
        setEntered(input);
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

  if (state?.clientSecret && state.orderNumber) {
    return (
      <section className={sectionCls}>
        <StepHeading
          step={4}
          aside={
            <a
              href="/checkout"
              className="shrink-0 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted ring-1 ring-ink/15 transition-colors hover:bg-ink hover:text-warm-white"
            >
              Edit order
            </a>
          }
        >
          Payment
        </StepHeading>
        <div className="overflow-hidden rounded-3xl bg-ivory-soft/60 ring-1 ring-line-light">
          <StripePaymentPanel
            clientSecret={state.clientSecret}
            orderNumber={state.orderNumber}
            billing={state.billing}
          />
        </div>
      </section>
    );
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={handleFormSubmit} className="flex flex-col gap-3">
      {couponCode && <input type="hidden" name="couponCode" value={couponCode} />}
      {applyStoreCredit && <input type="hidden" name="useStoreCredit" value="1" />}
      {state?.error && (
        <p role="alert" className={formError}>
          {state.error}
        </p>
      )}

      <section className={sectionCls}>
        <StepHeading step={1}>Contact</StepHeading>
        <Field id="email" label="Email address" type="email" autoComplete="email" defaultValue={defaultEmail} required />
      </section>

      <section className={sectionCls}>
        <StepHeading step={2}>Shipping address</StepHeading>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-6">
          <Field id="fullName" label="Full name" autoComplete="shipping name" required className="sm:col-span-6" />
          <Field ref={inputRef} id="line1" label="Address" autoComplete="shipping address-line1" required className="sm:col-span-4" />
          <Field ref={line2Ref} id="line2" label="Apt, suite (optional)" autoComplete="shipping address-line2" className="sm:col-span-2" />
          <Field ref={cityRef} id="city" label="City" autoComplete="shipping address-level2" required className="sm:col-span-2" />
          <Field ref={stateRef} id="state" label="State / Province" autoComplete="shipping address-level1" required className="sm:col-span-2" />
          <Field ref={postalRef} id="postalCode" label="Postal code" autoComplete="shipping postal-code" required className="sm:col-span-2" />
          <Field ref={countryRef} id="country" label="Country" autoComplete="shipping country-name" defaultValue="United States" required className="sm:col-span-3" />
          <Field id="phone" label="Phone (optional)" type="tel" autoComplete="tel" className="sm:col-span-3" />
        </div>
      </section>

      <section className={sectionCls}>
        <StepHeading step={3}>Billing address</StepHeading>

        <label className="group flex cursor-pointer select-none items-center gap-3 rounded-2xl bg-ivory-soft px-5 py-4 ring-1 ring-line-light">
          <input
            type="checkbox"
            checked={billingSame}
            onChange={(e) => setBillingSame(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className={`flex size-5 shrink-0 items-center justify-center rounded-md ring-1 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ink ${
              billingSame ? "bg-ink text-warm-white ring-ink" : "bg-white ring-ink/25"
            }`}
          >
            {billingSame && (
              <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            )}
          </span>
          <span className="text-[14px] text-ink-muted transition-colors group-hover:text-ink">
            Same as shipping address
          </span>
        </label>

        {billingSame && <input type="hidden" name="billingSameAsShipping" value="1" />}

        {!billingSame && (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-6">
            <Field id="billingFullName" label="Full name" autoComplete="billing name" required className="sm:col-span-6" />
            <Field id="billingLine1" label="Address" autoComplete="billing address-line1" required className="sm:col-span-4" />
            <Field id="billingLine2" label="Apt, suite (optional)" autoComplete="billing address-line2" className="sm:col-span-2" />
            <Field id="billingCity" label="City" autoComplete="billing address-level2" required className="sm:col-span-2" />
            <Field id="billingState" label="State / Province" autoComplete="billing address-level1" required className="sm:col-span-2" />
            <Field id="billingPostalCode" label="Postal code" autoComplete="billing postal-code" required className="sm:col-span-2" />
            <Field id="billingCountry" label="Country" autoComplete="billing country-name" defaultValue="United States" required className="sm:col-span-6" />
          </div>
        )}
      </section>

      <section className={sectionCls}>
        <StepHeading step={4}>Payment</StepHeading>
        <ul aria-label="Accepted payment methods" className="flex flex-wrap items-center gap-2">
          {[VisaMark, MastercardMark, AmexMark, DiscoverMark, KlarnaMark, AffirmMark, ZipMark].map((Mark, i) => (
            <li key={i} className="flex h-10 items-center justify-center rounded-full bg-white px-4 ring-1 ring-line-light">
              <Mark />
            </li>
          ))}
        </ul>
        <p className="mt-5 flex items-start gap-4 rounded-2xl bg-ivory-soft px-5 py-4 text-[14px] leading-relaxed text-ink-muted ring-1 ring-line-light">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold-ink/10 text-gold-ink">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <rect x="3" y="11" width="18" height="10" rx="2" />
              <path d="M7 11V7a5 5 0 0110 0v4" />
            </svg>
          </span>
          <span className="pt-1.5">
            <span className="font-medium text-ink">A secure payment panel</span> opens right here on this page. Pay by
            card, or buy now and pay later. Your card details never touch our servers.
          </span>
        </p>
      </section>

      {suggestion && (
        <div role="status" className="rounded-[28px] bg-gold-bright/15 p-6 ring-1 ring-gold-ink/30 sm:p-8">
          <p className="font-serif text-[22px] font-light text-ink">We found a more precise address</p>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-white/70 p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-dim">You entered</p>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">
                {entered?.line1}
                {entered?.line2 ? ` ${entered.line2}` : ""}
                <br />
                {entered?.city}, {entered?.state} {entered?.postalCode}
              </p>
            </div>
            <div className="rounded-2xl bg-white p-5 ring-1 ring-gold-ink/40">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-ink">We suggest</p>
              <p className="mt-2 text-[14px] font-medium leading-relaxed text-ink">
                {suggestion.line1}
                {suggestion.line2 ? ` ${suggestion.line2}` : ""}
                <br />
                {suggestion.city}, {suggestion.state} {suggestion.postalCode}
              </p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={useSuggestedAddress} className={pillClass("dark")}>
              Use suggested
              <PillArrow variant="dark" />
            </button>
            <button type="button" onClick={keepEnteredAddress} className={pillClass("outline-dark")}>
              Keep as entered
            </button>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={pending || checkingAddress || !!suggestion}
        className={pillClass("dark", "mt-2 h-16 w-full justify-between disabled:opacity-60")}
      >
        {checkingAddress ? "Verifying address…" : pending ? "Loading payment…" : "Continue to payment"}
        <PillArrow variant="dark" />
      </button>
    </form>
  );
}
