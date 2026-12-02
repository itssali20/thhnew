"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCoupon } from "@/actions/admin";
import type { AdminState } from "@/actions/admin";

const inputCls =
  "w-full border border-stone-200 rounded-lg px-4 py-2.5 text-[14px] text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-200 focus:border-amber-400 transition";
const labelCls =
  "block text-[11px] tracking-[0.12em] uppercase font-semibold text-stone-500 mb-1.5";

export default function CouponCreateForm() {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(
    createCoupon,
    undefined
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="bg-white border border-stone-200 rounded-xl shadow-sm p-6 lg:p-7"
    >
      <h2 className="text-[13px] tracking-[0.18em] uppercase font-semibold text-stone-700 mb-5">
        New Coupon
      </h2>

      {state?.error && (
        <p className="text-[13px] text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5 mb-4">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="text-[13px] text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-4 py-2.5 mb-4">
          Coupon created.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label htmlFor="code" className={labelCls}>Code</label>
          <input id="code" name="code" type="text" placeholder="WELCOME10" required className={`${inputCls} uppercase`} />
        </div>
        <div>
          <label htmlFor="percentOff" className={labelCls}>Discount %</label>
          <input id="percentOff" name="percentOff" type="number" min={1} max={100} placeholder="10" required className={inputCls} />
        </div>
        <div>
          <label htmlFor="maxRedemptions" className={labelCls}>Max Uses (optional)</label>
          <input id="maxRedemptions" name="maxRedemptions" type="number" min={1} placeholder="Unlimited" className={inputCls} />
        </div>
        <div>
          <label htmlFor="expiresAt" className={labelCls}>Expires (optional)</label>
          <input id="expiresAt" name="expiresAt" type="date" className={inputCls} />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="bg-stone-900 text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-7 py-3 rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create Coupon"}
      </button>
    </form>
  );
}
