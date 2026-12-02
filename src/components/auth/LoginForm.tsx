"use client";

import { useActionState } from "react";
import { login, type AuthState } from "@/actions/auth";
import { fieldCls, labelCls } from "./AuthLayout";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    login,
    undefined
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state?.error && (
        <p className="text-[12px] font-light text-red-400 border border-red-400/30 bg-red-400/5 px-4 py-3">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="email" className={labelCls}>
          Email Address
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className={fieldCls} />
      </div>

      <div>
        <label htmlFor="password" className={labelCls}>
          Password
        </label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className={fieldCls} />
      </div>

      <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <input
          id="remember"
          name="remember"
          type="checkbox"
          defaultChecked
          className="w-4 h-4 accent-gold-soft"
        />
        <span className="text-[12px] font-light text-warm-muted">
          Remember me on this device
        </span>
      </label>

      {state?.needsTwoFactor && (
        <div>
          <label htmlFor="code" className={labelCls}>
            Authentication Code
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
          <p className="mt-2 text-[11px] font-light text-warm-muted">
            Enter the code from your authenticator app.
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
      >
        {pending ? "Signing in…" : state?.needsTwoFactor ? "Verify & Sign In" : "Sign In"}
      </button>
    </form>
  );
}
