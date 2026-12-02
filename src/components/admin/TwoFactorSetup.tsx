"use client";

import { useState, useTransition } from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { startTwoFactorSetup, confirmTwoFactorSetup, disableTwoFactor, type TwoFactorState } from "@/actions/rbac-2fa";

export default function TwoFactorSetup({
  enabled,
  isOwnProfile,
  employeeId,
}: {
  enabled: boolean;
  isOwnProfile: boolean;
  employeeId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [setup, setSetup] = useState<{ secret: string; qrDataUrl: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [confirmState, confirmAction, confirmPending] = useActionState<TwoFactorState, FormData>(
    async (prev, formData) => {
      const res = await confirmTwoFactorSetup(prev, formData);
      if (res?.ok) {
        setSetup(null);
        router.refresh();
      }
      return res;
    },
    undefined
  );

  function begin() {
    setError(null);
    startTransition(async () => {
      const res = await startTwoFactorSetup();
      if (!res.ok) return setError(res.error);
      setSetup({ secret: res.secret, qrDataUrl: res.qrDataUrl });
    });
  }

  function disable() {
    setError(null);
    startTransition(async () => {
      const res = await disableTwoFactor(isOwnProfile ? undefined : employeeId);
      if (res?.error) return setError(res.error);
      setSetup(null);
      router.refresh();
    });
  }

  return (
    <div className="border border-stone-100 rounded-lg p-5">
      <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">
        Two-Factor Authentication
      </p>
      <p className="text-[12px] text-stone-400 mb-4">
        Optional. Adds a 6-digit code from an authenticator app on top of the password.
      </p>

      {error && <p className="text-[12px] text-red-600 mb-3">{error}</p>}

      {enabled ? (
        <div className="flex items-center gap-3">
          <span className="text-[11px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            Enabled
          </span>
          {(isOwnProfile || true) && (
            <button
              type="button"
              disabled={pending}
              onClick={disable}
              className="text-[11px] tracking-[0.12em] uppercase font-semibold text-red-500 hover:text-red-700 disabled:opacity-50"
            >
              Disable
            </button>
          )}
        </div>
      ) : !isOwnProfile ? (
        <span className="text-[11px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full bg-stone-100 text-stone-500 border border-stone-200">
          Not Enabled
        </span>
      ) : setup ? (
        <form action={confirmAction} className="space-y-4">
          {confirmState?.error && <p className="text-[12px] text-red-600">{confirmState.error}</p>}
          <div className="flex items-start gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qrDataUrl} alt="2FA QR code" width={140} height={140} className="border border-stone-200 rounded-lg" />
            <div className="text-[12px] text-stone-500 leading-relaxed">
              <p className="mb-2">Scan with an authenticator app (Google Authenticator, Authy, 1Password), then enter the 6-digit code it shows.</p>
              <p className="font-mono text-[11px] text-stone-400 break-all">Manual key: {setup.secret}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              name="code"
              inputMode="numeric"
              placeholder="123456"
              required
              className="border border-stone-200 rounded-lg px-3 py-2 text-[14px] font-mono w-32 focus:outline-none focus:border-amber-700"
            />
            <button
              type="submit"
              disabled={confirmPending}
              className="bg-stone-900 text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-5 py-2.5 rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-60"
            >
              {confirmPending ? "Verifying…" : "Confirm & Enable"}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={begin}
          className="border border-stone-200 text-stone-700 text-[11px] tracking-[0.15em] uppercase font-medium px-5 py-2.5 rounded-lg hover:border-amber-700 hover:text-amber-700 transition-colors disabled:opacity-50"
        >
          {pending ? "Generating…" : "Set Up Two-Factor"}
        </button>
      )}
    </div>
  );
}
