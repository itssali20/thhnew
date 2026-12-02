"use client";

import { useEffect, useState, useTransition } from "react";
import { inlineSignIn, inlineSignUp } from "@/actions/inline-auth";
import { sendEmailOTP, verifyEmailOTP } from "@/actions/verification";

type Prefill = { name?: string; email?: string; phone?: string };

interface Props {
  open: boolean;
  onClose: () => void;
  onAuthed: () => void;
  prefill?: Prefill;
  /** Overrides the subtitle shown under the title, callers outside the
   * warranty flow (e.g. Design My Space) need their own framing. */
  subtitle?: string;
  /** Overrides the "Create Account" tab's default mode when the modal opens. */
  defaultMode?: Mode;
}

type Mode = "signin" | "signup";
type SignupStep = "details" | "verify";

const fieldCls =
  "w-full bg-white border border-line-light text-ink placeholder-ink-dim rounded-lg px-4 py-3 text-[15px] focus:outline-none focus:border-gold-ink focus:ring-2 focus:ring-gold-ink/15 transition-colors [color-scheme:light]";

const labelCls =
  "block text-[12px] tracking-[0.14em] uppercase font-semibold text-ink-muted mb-2";

export default function AuthGateModal({ open, onClose, onAuthed, prefill, subtitle, defaultMode }: Props) {
  const [mode, setMode] = useState<Mode>(defaultMode ?? "signin");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Sign in
  const [siEmail, setSiEmail] = useState(prefill?.email ?? "");
  const [siPassword, setSiPassword] = useState("");

  // Sign up
  const [suStep, setSuStep] = useState<SignupStep>("details");
  const [suName, setSuName] = useState(prefill?.name ?? "");
  const [suEmail, setSuEmail] = useState(prefill?.email ?? "");
  const [suPhone, setSuPhone] = useState(prefill?.phone ?? "");
  const [suPassword, setSuPassword] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);

  // Keep prefill in sync when the modal (re)opens
  useEffect(() => {
    if (open) {
      setSiEmail(prefill?.email ?? "");
      setSuName(prefill?.name ?? "");
      setSuEmail(prefill?.email ?? "");
      setSuPhone(prefill?.phone ?? "");
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setSuStep("details");
    setCode("");
    setDevCode(null);
  }

  /* ── Sign in ── */
  function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await inlineSignIn(siEmail, siPassword);
      if (!res.ok) { setError(res.error); return; }
      onAuthed();
    });
  }

  /* ── Sign up: step 1 → send OTP ── */
  function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (suPassword.length < 8) { setError("Password must be at least 8 characters."); return; }
    startTransition(async () => {
      const res = await sendEmailOTP(suEmail);
      if (!res.ok) { setError(res.error); return; }
      setDevCode(res.devCode ?? null);
      setSuStep("verify");
    });
  }

  /* ── Sign up: step 2 → verify + create ── */
  function handleVerifyAndCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const check = await verifyEmailOTP(suEmail, code);
      if (!check.ok) { setError(check.error); return; }
      const res = await inlineSignUp({
        name: suName,
        email: suEmail,
        password: suPassword,
        phone: suPhone,
      });
      if (!res.ok) { setError(res.error); return; }
      onAuthed();
    });
  }

  function handleResend() {
    setError(null);
    startTransition(async () => {
      const res = await sendEmailOTP(suEmail);
      if (!res.ok) { setError(res.error); return; }
      setDevCode(res.devCode ?? null);
    });
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-8"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink/40 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Card */}
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-[0_30px_90px_rgba(40,30,15,0.28)] overflow-hidden animate-fade-in max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="relative px-8 pt-8 pb-6 text-center border-b border-line-light">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-5 top-5 text-ink-dim hover:text-ink transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-gold-ink/10 text-gold-ink mb-4">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </span>
          <h2 className="font-serif text-[26px] font-light text-ink leading-tight">
            {mode === "signin" ? "Sign In" : "Create Your Account"}
          </h2>
          <p className="text-ink-muted text-[13.5px] mt-2 leading-relaxed">
            {subtitle ??
              "Your registration is already saved, this just connects it to your account so you can view and manage it anytime. Your details are already filled in."}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex px-8 pt-6">
          <div className="flex w-full rounded-lg bg-ivory-soft p-1 border border-line-light">
            {(["signin", "signup"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`flex-1 rounded-md py-2.5 text-[12px] tracking-[0.12em] uppercase font-semibold transition-colors ${
                  mode === m ? "bg-white text-ink shadow-sm" : "text-ink-muted hover:text-ink"
                }`}
              >
                {m === "signin" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>
        </div>

        <div className="px-8 py-7">
          {error && (
            <div className="mb-5 bg-red-50 border border-red-200 text-red-700 text-[13px] px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {/* ── SIGN IN ── */}
          {mode === "signin" && (
            <form onSubmit={handleSignIn} className="space-y-5">
              <div>
                <label htmlFor="si-email" className={labelCls}>Email Address</label>
                <input
                  id="si-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={siEmail}
                  onChange={(e) => setSiEmail(e.target.value)}
                  className={fieldCls}
                />
              </div>
              <div>
                <label htmlFor="si-password" className={labelCls}>Password</label>
                <input
                  id="si-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={siPassword}
                  onChange={(e) => setSiPassword(e.target.value)}
                  className={fieldCls}
                />
              </div>
              <button
                type="submit"
                disabled={pending}
                className="w-full bg-gold-ink hover:bg-ink disabled:opacity-50 text-white text-[12px] tracking-[0.2em] uppercase font-semibold py-3.5 rounded-lg transition-colors"
              >
                {pending ? "Signing in…" : "Sign In & Connect"}
              </button>
            </form>
          )}

          {/* ── SIGN UP ── */}
          {mode === "signup" && suStep === "details" && (
            <form onSubmit={handleSendCode} className="space-y-5">
              <div>
                <label htmlFor="su-name" className={labelCls}>Full Name</label>
                <input
                  id="su-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={suName}
                  onChange={(e) => setSuName(e.target.value)}
                  className={fieldCls}
                />
              </div>
              <div>
                <label htmlFor="su-email" className={labelCls}>Email Address</label>
                <input
                  id="su-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={suEmail}
                  onChange={(e) => setSuEmail(e.target.value)}
                  className={fieldCls}
                />
              </div>
              <div>
                <label htmlFor="su-password" className={labelCls}>Password</label>
                <input
                  id="su-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={suPassword}
                  onChange={(e) => setSuPassword(e.target.value)}
                  className={fieldCls}
                />
                <p className="mt-1.5 text-[12px] text-ink-dim">At least 8 characters.</p>
              </div>
              <button
                type="submit"
                disabled={pending}
                className="w-full bg-gold-ink hover:bg-ink disabled:opacity-50 text-white text-[12px] tracking-[0.2em] uppercase font-semibold py-3.5 rounded-lg transition-colors"
              >
                {pending ? "Sending code…" : "Continue & Verify Email"}
              </button>
            </form>
          )}

          {mode === "signup" && suStep === "verify" && (
            <form onSubmit={handleVerifyAndCreate} className="space-y-5">
              <div className="border border-line-light bg-ivory-soft px-4 py-3 text-[13px] text-ink-muted leading-relaxed rounded-lg">
                We sent a 6-digit code to{" "}
                <span className="text-ink font-medium">{suEmail}</span>.
              </div>
              {devCode && (
                <div className="border border-amber-300 bg-amber-50 px-4 py-2.5 text-[12px] text-amber-700 rounded-lg">
                  <span className="font-semibold uppercase tracking-widest text-[10px] block mb-0.5">Dev mode</span>
                  Code: <span className="font-mono font-bold tracking-[0.3em]">{devCode}</span>
                </div>
              )}
              <div>
                <label htmlFor="su-code" className={labelCls}>Verification Code</label>
                <input
                  id="su-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className={`${fieldCls} text-center text-[26px] tracking-[0.5em] font-light`}
                />
              </div>
              <button
                type="submit"
                disabled={pending || code.length !== 6}
                className="w-full bg-gold-ink hover:bg-ink disabled:opacity-50 text-white text-[12px] tracking-[0.2em] uppercase font-semibold py-3.5 rounded-lg transition-colors"
              >
                {pending ? "Creating account…" : "Verify & Connect"}
              </button>
              <div className="flex items-center justify-between text-[12px] text-ink-muted">
                <button type="button" onClick={() => { setSuStep("details"); setCode(""); setError(null); }} className="hover:text-ink transition-colors">
                  ← Back
                </button>
                <button type="button" onClick={handleResend} disabled={pending} className="hover:text-ink transition-colors disabled:opacity-50">
                  Resend code
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
