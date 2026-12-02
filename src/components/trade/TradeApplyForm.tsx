"use client";

import { useActionState } from "react";
import Link from "next/link";
import { applyForTrade, type TradeState } from "@/actions/trade";
import { TRADE_TYPES } from "@/lib/trade-constants";

const inputCls =
  "w-full border border-line-light bg-white px-4 py-3 text-[14px] font-normal text-ink placeholder:text-ink-dim focus:outline-none focus:border-gold-ink transition-colors rounded-lg";

export default function TradeApplyForm({
  defaultType,
  isReapply = false,
}: {
  defaultType?: string;
  isReapply?: boolean;
}) {
  const [state, formAction, pending] = useActionState<TradeState, FormData>(
    applyForTrade,
    undefined
  );

  if (state?.ok) {
    return (
      <div className="border border-gold-ink/30 bg-gold-ink/5 rounded-2xl px-8 py-12 text-center">
        <p className="font-serif text-2xl font-normal text-ink mb-3">
          Application received
        </p>
        <p className="text-[15px] font-normal text-ink-muted leading-relaxed max-w-md mx-auto">
          Our trade team reviews new applications within 1 to 2 business days. You can
          track your status any time from your account.
        </p>
        <Link
          href="/account/trade"
          className="mt-7 inline-block bg-ink text-ivory text-[11px] tracking-[0.24em] uppercase font-semibold px-9 py-4 rounded-lg hover:bg-gold-ink transition-colors"
        >
          View My Trade Status
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="border border-line-light bg-white rounded-2xl p-7 lg:p-9 space-y-6 shadow-[0_4px_32px_rgba(40,30,15,0.06)]">
      {isReapply && (
        <p className="text-[13px] font-normal text-ink-muted border border-line-light bg-ivory-soft rounded-lg px-4 py-3">
          Your previous application wasn&apos;t approved. Update your details below and resubmit.
        </p>
      )}

      {state?.needsAuth && (
        <p className="text-[13px] text-gold-ink">
          Please{" "}
          <Link href="/login?callbackUrl=/trade" className="underline underline-offset-2">
            sign in
          </Link>{" "}
          to apply for a trade account.
        </p>
      )}
      {state?.error && <p className="text-[13px] text-red-600">{state.error}</p>}

      <div>
        <label className="block text-[11px] tracking-[0.22em] uppercase font-semibold text-ink-muted mb-2.5">
          Professional Category *
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {TRADE_TYPES.map((t, i) => (
            <label
              key={t.value}
              className="flex items-start gap-3 border border-line-light rounded-lg px-4 py-3 cursor-pointer hover:border-ink/20 transition-colors has-[:checked]:border-gold-ink has-[:checked]:bg-gold-ink/5"
            >
              <input
                type="radio"
                name="type"
                value={t.value}
                defaultChecked={defaultType ? defaultType === t.value : i === 0}
                className="mt-1 accent-gold-ink"
              />
              <span>
                <span className="block text-[13px] font-medium text-ink">{t.label}</span>
                <span className="block text-[11px] font-normal text-ink-dim mt-0.5">{t.blurb}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Company / Studio Name *">
          <input name="companyName" required placeholder="Studio name" className={inputCls} />
        </Field>
        <Field label="Website">
          <input name="website" placeholder="https://" className={inputCls} />
        </Field>
        <Field label="Phone">
          <input name="phone" type="tel" placeholder="Phone" className={inputCls} />
        </Field>
        <Field label="Location">
          <input name="location" placeholder="City, State" className={inputCls} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="License / Tax ID / Registration No.">
            <input name="license" placeholder="For verification" className={inputCls} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="About your practice (shown on your designer profile)">
            <textarea name="bio" rows={3} placeholder="Tell clients about your work…" className={inputCls} />
          </Field>
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full bg-ink text-ivory text-[11px] tracking-[0.24em] uppercase font-semibold py-4 rounded-lg hover:bg-gold-ink transition-colors disabled:opacity-60"
      >
        {pending ? "Submitting…" : isReapply ? "Resubmit Application" : "Submit Application"}
      </button>

      <p className="text-[12px] text-ink-muted leading-relaxed text-center">
        By submitting, you agree to the{" "}
        <Link
          href="/trade/terms"
          className="text-gold-ink font-medium hover:text-ink transition-colors underline underline-offset-2"
        >
          Trade Program Terms &amp; Conditions
        </Link>
        . Participation is subject to approval.
      </p>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] tracking-[0.22em] uppercase font-semibold text-ink-muted mb-2.5">
        {label}
      </span>
      {children}
    </label>
  );
}
