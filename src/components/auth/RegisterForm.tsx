"use client";

import { useState, useTransition, useRef } from "react";
import { useActionState } from "react";
import { register, type AuthState } from "@/actions/auth";
import { sendEmailOTP, verifyEmailOTP } from "@/actions/verification";
import { fieldCls, labelCls } from "./AuthLayout";

type Step = 1 | 2 | 3;

type StepOneData = {
  name: string;
  email: string;
  password: string;
  phone: string;
  dateOfBirth: string;
};

/* ── Step indicators ── */
function StepDots({ current }: { current: Step }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {([1, 2, 3] as Step[]).map((s) => (
        <div key={s} className="flex items-center gap-2">
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold transition-all duration-300 ${
              s < current
                ? "bg-gold-soft text-night"
                : s === current
                ? "bg-warm-white text-night"
                : "bg-night-soft border border-hairline text-warm-dim"
            }`}
          >
            {s < current ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            ) : s}
          </div>
          {s < 3 && (
            <div className={`w-8 h-px transition-colors duration-300 ${s < current ? "bg-gold-soft/60" : "bg-hairline"}`} />
          )}
        </div>
      ))}
      <span className="ml-2 text-[11px] tracking-[0.18em] uppercase font-light text-warm-dim">
        Step {current} of 3
      </span>
    </div>
  );
}

/* ── Field error ── */
function FieldError({ msg }: { msg: string }) {
  return (
    <p className="mt-1.5 text-[11px] font-light text-red-400">{msg}</p>
  );
}

export default function RegisterForm() {
  const [step, setStep] = useState<Step>(1);
  const [stepOneData, setStepOneData] = useState<StepOneData | null>(null);
  const [code, setCode] = useState("");
  const [stepError, setStepError] = useState<string | null>(null);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [registerState, formAction, registerPending] = useActionState<AuthState, FormData>(
    register,
    undefined
  );
  const step3FormRef = useRef<HTMLFormElement>(null);

  /* ── Step 3: address ── */
  const addressInputRef = useRef<HTMLInputElement>(null);
  const cityRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef<HTMLInputElement>(null);
  const postalRef = useRef<HTMLInputElement>(null);
  const countryRef = useRef<HTMLInputElement>(null);

  /* ── Step 1: collect info & send OTP ── */
  function handleStepOne(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStepError(null);
    const fd = new FormData(e.currentTarget);
    const name = (fd.get("name") as string).trim();
    const email = (fd.get("email") as string).trim();
    const password = fd.get("password") as string;
    const phone = (fd.get("phone") as string | null) ?? "";
    const dateOfBirth = (fd.get("dateOfBirth") as string | null) ?? "";

    if (!name || !email || !password || !phone) return;

    startTransition(async () => {
      const res = await sendEmailOTP(email);
      if (!res.ok) { setStepError(res.error); return; }
      setDevCode(res.devCode ?? null);
      setStepOneData({ name, email, password, phone, dateOfBirth });
      setStep(2);
    });
  }

  /* ── Step 2: verify OTP ── */
  function handleStepTwo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStepError(null);
    if (!code.trim() || !stepOneData) return;

    startTransition(async () => {
      const res = await verifyEmailOTP(stepOneData.email, code);
      if (!res.ok) { setStepError(res.error); return; }
      setStep(3);
    });
  }

  /* ── Resend OTP ── */
  function handleResend() {
    if (!stepOneData) return;
    setStepError(null);
    setResendMsg(null);
    startTransition(async () => {
      const res = await sendEmailOTP(stepOneData.email);
      if (!res.ok) { setStepError(res.error); return; }
      setDevCode(res.devCode ?? null);
      setResendMsg("A new code has been sent.");
    });
  }

  /* ── Step 3 skip: submit with no address ── */
  function handleSkip() {
    step3FormRef.current?.requestSubmit();
  }

  const inputPending = isPending || registerPending;

  /* ──────────────── RENDER ──────────────── */

  return (
    <div>
      <StepDots current={step} />

      {/* ── STEP 1 ── */}
      {step === 1 && (
        <form onSubmit={handleStepOne} className="flex flex-col gap-5">
          {stepError && <FieldError msg={stepError} />}

          <div>
            <label htmlFor="name" className={labelCls}>Full Name</label>
            <input id="name" name="name" type="text" required autoComplete="name" className={fieldCls} />
          </div>

          <div>
            <label htmlFor="email" className={labelCls}>Email Address</label>
            <input id="email" name="email" type="email" required autoComplete="email" className={fieldCls} />
          </div>

          <div>
            <label htmlFor="password" className={labelCls}>Password</label>
            <input id="password" name="password" type="password" required autoComplete="new-password" minLength={8} className={fieldCls} />
            <p className="mt-2 text-[11px] font-light text-warm-dim">At least 8 characters.</p>
          </div>

          <div>
            <label htmlFor="phone" className={labelCls}>Phone Number</label>
            <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="+1 (555) 000-0000" className={fieldCls} />
          </div>

          <div>
            <label htmlFor="dateOfBirth" className={labelCls}>
              Date of Birth <span className="text-warm-dim normal-case tracking-normal">(optional, so we can send a birthday gift)</span>
            </label>
            <input id="dateOfBirth" name="dateOfBirth" type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} className={fieldCls} />
          </div>

          <button
            type="submit"
            disabled={inputPending}
            className="mt-2 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {inputPending ? "Sending code…" : "Continue & Verify Email"}
            {!inputPending && <span>→</span>}
          </button>
        </form>
      )}

      {/* ── STEP 2 ── */}
      {step === 2 && stepOneData && (
        <form onSubmit={handleStepTwo} className="flex flex-col gap-6">
          <div className="border border-hairline bg-night-soft px-5 py-4 text-[13px] font-light text-warm-muted leading-relaxed">
            We sent a 6-digit code to{" "}
            <span className="text-warm-white font-normal">{stepOneData.email}</span>.
            Enter it below to confirm your email.
          </div>

          {devCode && (
            <div className="border border-amber-500/40 bg-amber-500/10 px-5 py-3 text-[12px] font-light text-amber-300 leading-relaxed">
              <span className="font-semibold uppercase tracking-widest text-[10px] text-amber-400 block mb-1">Dev mode, code not emailed</span>
              Your verification code is{" "}
              <span className="font-mono font-bold text-[16px] text-amber-200 tracking-[0.3em]">{devCode}</span>
            </div>
          )}

          {stepError && <FieldError msg={stepError} />}
          {resendMsg && <p className="text-[11px] text-gold-soft">{resendMsg}</p>}

          <div>
            <label htmlFor="code" className={labelCls}>Verification Code</label>
            <input
              id="code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              required
              autoFocus
              className={`${fieldCls} text-center text-[28px] tracking-[0.5em] font-light`}
            />
          </div>

          <button
            type="submit"
            disabled={inputPending || code.length !== 6}
            className="bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
          >
            {inputPending ? "Verifying…" : "Verify Code"}
          </button>

          <div className="flex items-center justify-between text-[11px] font-light text-warm-dim">
            <button
              type="button"
              onClick={() => { setStep(1); setStepError(null); setCode(""); }}
              className="hover:text-warm-white transition-colors"
            >
              ← Change email
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={inputPending}
              className="hover:text-warm-white transition-colors disabled:opacity-50"
            >
              Resend code
            </button>
          </div>
        </form>
      )}

      {/* ── STEP 3 ── */}
      {step === 3 && stepOneData && (
        <div>
          <div className="mb-6">
            <h2 className="text-[16px] font-light text-warm-white mb-1">
              Add a delivery address
            </h2>
            <p className="text-[13px] font-light text-warm-dim">
              Save your address for faster checkout, or skip and add it later.
            </p>
          </div>

          {registerState?.error && (
            <p className="mb-5 text-[12px] font-light text-red-400 border border-red-400/30 bg-red-400/5 px-4 py-3">
              {registerState.error}
            </p>
          )}

          <form ref={step3FormRef} action={formAction} className="flex flex-col gap-5">
            {/* Hidden: carry step 1 data */}
            <input type="hidden" name="name" value={stepOneData.name} />
            <input type="hidden" name="email" value={stepOneData.email} />
            <input type="hidden" name="password" value={stepOneData.password} />
            <input type="hidden" name="phone" value={stepOneData.phone} />
            <input type="hidden" name="dateOfBirth" value={stepOneData.dateOfBirth} />

            <div>
              <label htmlFor="line1" className={labelCls}>Street Address</label>
              <input
                ref={addressInputRef}
                id="line1"
                name="line1"
                type="text"
                autoComplete="address-line1"
                className={fieldCls}
              />
            </div>

            <div>
              <label htmlFor="line2" className={labelCls}>
                Apt / Suite <span className="text-warm-dim normal-case tracking-normal">(optional)</span>
              </label>
              <input id="line2" name="line2" type="text" autoComplete="address-line2" placeholder="Apt 4B" className={fieldCls} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="city" className={labelCls}>City</label>
                <input ref={cityRef} id="city" name="city" type="text" autoComplete="address-level2" className={fieldCls} />
              </div>
              <div>
                <label htmlFor="state" className={labelCls}>State / Province</label>
                <input ref={stateRef} id="state" name="state" type="text" autoComplete="address-level1" className={fieldCls} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="postalCode" className={labelCls}>Postal Code</label>
                <input ref={postalRef} id="postalCode" name="postalCode" type="text" autoComplete="postal-code" className={fieldCls} />
              </div>
              <div>
                <label htmlFor="country" className={labelCls}>Country</label>
                <input ref={countryRef} id="country" name="country" type="text" autoComplete="country-name" defaultValue="United States" className={fieldCls} />
              </div>
            </div>

            <button
              type="submit"
              disabled={registerPending}
              className="mt-2 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
            >
              {registerPending ? "Creating account…" : "Complete Registration"}
            </button>
          </form>

          <button
            type="button"
            onClick={handleSkip}
            disabled={registerPending}
            className="mt-4 w-full text-center text-[11px] tracking-[0.2em] uppercase font-light text-warm-dim hover:text-warm-white transition-colors disabled:opacity-50"
          >
            Skip for now →
          </button>
        </div>
      )}
    </div>
  );
}
