"use client";

import { useActionState } from "react";
import { setCustomerPassword, type SetCustomerPasswordState } from "@/actions/customer-account-setup";
import { fieldCls, labelCls } from "@/components/auth/AuthLayout";

export default function SetCustomerPasswordForm({ token }: { token: string }) {
  const action = setCustomerPassword.bind(null, token);
  const [state, formAction, pending] = useActionState<SetCustomerPasswordState, FormData>(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state?.error && (
        <p className="text-[12px] font-light text-red-400 border border-red-400/30 bg-red-400/5 px-4 py-3">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="password" className={labelCls}>
          New Password
        </label>
        <input id="password" name="password" type="password" required autoComplete="new-password" className={fieldCls} />
        <p className="mt-2 text-[11px] font-light text-warm-dim">At least 8 characters.</p>
      </div>

      <div>
        <label htmlFor="confirmPassword" className={labelCls}>
          Confirm Password
        </label>
        <input id="confirmPassword" name="confirmPassword" type="password" required autoComplete="new-password" className={fieldCls} />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-2 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Set Password & Sign In"}
      </button>
    </form>
  );
}
