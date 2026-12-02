"use client";

import { useActionState } from "react";
import { redeemPoints, type RedeemState } from "@/actions/loyalty";
import { REDEMPTION_OPTIONS } from "@/lib/loyalty-constants";

export default function RedeemForm({ currentPoints }: { currentPoints: number }) {
  const [state, formAction, pending] = useActionState<RedeemState, FormData>(
    redeemPoints,
    undefined
  );

  return (
    <div>
      {state?.ok && (
        <div className="mb-5 border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-normal text-emerald-700 rounded-lg">
          ${state.creditAmount} store credit added to your account.
        </div>
      )}
      {state?.error && (
        <div className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-normal text-red-600 rounded-lg">
          {state.error}
        </div>
      )}

      <div className="space-y-3">
        {REDEMPTION_OPTIONS.map((option) => {
          const canRedeem = currentPoints >= option.points;
          return (
            <form key={option.points} action={formAction}>
              <input type="hidden" name="points" value={option.points} />
              <div
                className={`bg-white border rounded-xl flex items-center justify-between px-6 py-5 transition-all ${
                  canRedeem
                    ? "border-line-light hover:border-gold-ink/40 hover:shadow-[0_2px_16px_rgba(40,30,15,0.06)]"
                    : "border-line-light opacity-45"
                }`}
              >
                <div>
                  <p className="text-[15px] font-medium text-ink">
                    {option.points.toLocaleString()} Points
                  </p>
                  <p className="text-[13px] text-ink-muted mt-1">
                    = <span className="text-gold-ink font-semibold">${option.credit} store credit</span>
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={!canRedeem || pending}
                  className="text-[11px] tracking-[0.22em] uppercase font-semibold px-5 py-2.5 bg-gold-ink text-white rounded-lg hover:bg-ink transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-gold-ink"
                >
                  {pending ? "…" : "Redeem"}
                </button>
              </div>
            </form>
          );
        })}
      </div>
    </div>
  );
}
