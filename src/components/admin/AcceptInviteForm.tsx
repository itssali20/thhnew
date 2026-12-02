"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  startEmployeeVerification,
  completeEmployeeVerification,
  resendEmployeeVerification,
  type StartVerificationState,
  type CompleteVerificationState,
} from "@/actions/rbac-invite-accept";
import { fieldCls, labelCls } from "@/components/auth/AuthLayout";

export default function AcceptInviteForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");

  const startAction = startEmployeeVerification.bind(null, token);
  const [startState, startFormAction, starting] = useActionState<StartVerificationState, FormData>(
    startAction,
    undefined
  );

  // Advance to the code step once the OTP has been sent.
  useEffect(() => {
    if (startState?.ok) setMaskedEmail(startState.email);
  }, [startState]);

  const onCode = startState?.ok === true;

  if (onCode) {
    return (
      <CodeStep
        token={token}
        password={password}
        maskedEmail={maskedEmail}
        devCode={startState?.ok ? startState.devCode : undefined}
      />
    );
  }

  return (
    <form action={startFormAction} className="flex flex-col gap-5">
      {startState && !startState.ok && (
        <p className="text-[12px] font-light text-red-400 border border-red-400/30 bg-red-400/5 px-4 py-3">
          {startState.error}
        </p>
      )}

      <div>
        <label htmlFor="password" className={labelCls}>
          New Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={fieldCls}
        />
        <p className="mt-2 text-[11px] font-light text-warm-dim">
          At least 10 characters, with uppercase, lowercase and a number.
        </p>
      </div>

      <div>
        <label htmlFor="confirmPassword" className={labelCls}>
          Confirm Password
        </label>
        <input id="confirmPassword" name="confirmPassword" type="password" required autoComplete="new-password" className={fieldCls} />
      </div>

      <button
        type="submit"
        disabled={starting}
        className="mt-2 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
      >
        {starting ? "Sending code…" : "Continue →"}
      </button>
    </form>
  );
}

function CodeStep({
  token,
  password,
  maskedEmail,
  devCode,
}: {
  token: string;
  password: string;
  maskedEmail: string;
  devCode?: string;
}) {
  const completeAction = completeEmployeeVerification.bind(null, token, password);
  const [state, formAction, pending] = useActionState<CompleteVerificationState, FormData>(
    completeAction,
    undefined
  );

  const [resendPending, startResend] = useTransition();
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const resendTokenRef = useRef(token);

  function resend() {
    setResendMsg(null);
    startResend(async () => {
      const res = await resendEmployeeVerification(resendTokenRef.current);
      setResendMsg(res?.ok ? "A new code is on its way." : res?.error ?? "Could not resend the code.");
    });
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <p className="text-[12px] font-light text-warm-muted leading-relaxed">
        We emailed a 6-digit verification code to <strong className="text-warm-white">{maskedEmail}</strong>.
        Enter it below to finish setting up your account, you&apos;ll only need to do this once.
      </p>

      {devCode && (
        <p className="text-[11px] font-light text-gold-soft border border-gold-soft/30 bg-gold-soft/5 px-4 py-3">
          Dev mode, your code is <strong>{devCode}</strong>
        </p>
      )}

      {state?.error && (
        <p className="text-[12px] font-light text-red-400 border border-red-400/30 bg-red-400/5 px-4 py-3">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="code" className={labelCls}>
          Verification Code
        </label>
        <input
          id="code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="6-digit code"
          required
          autoFocus
          className={fieldCls}
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-2 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
      >
        {pending ? "Verifying…" : "Verify & Sign In"}
      </button>

      <button
        type="button"
        onClick={resend}
        disabled={resendPending}
        className="text-[11px] font-light tracking-[0.16em] uppercase text-warm-dim hover:text-warm-white transition-colors disabled:opacity-60"
      >
        {resendPending ? "Resending…" : "Resend code"}
      </button>
      {resendMsg && <p className="text-[11px] font-light text-warm-muted">{resendMsg}</p>}
    </form>
  );
}
