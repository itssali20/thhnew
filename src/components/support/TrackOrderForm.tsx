"use client";

import { useActionState } from "react";
import { trackOrder, type TrackState } from "@/actions/orders";

export default function TrackOrderForm() {
  const [state, formAction, pending] = useActionState<TrackState, FormData>(
    trackOrder,
    undefined
  );

  const inputCls =
    "w-full border border-ink/20 bg-white/60 px-4 py-3.5 text-[14px] tracking-[0.02em] font-normal text-ink placeholder:text-ink-dim focus:outline-none focus:border-gold-ink transition-colors duration-200";

  return (
    <div className="border-t border-line-light pt-8">
      <form action={formAction} className="flex flex-col gap-4 max-w-[460px]">
        {state?.error && (
          <p className="text-[13px] font-normal text-red-600 border border-red-300 bg-red-50 px-4 py-3">
            {state.error}
          </p>
        )}

        <div>
          <label className="text-[11px] tracking-[0.2em] uppercase font-semibold text-ink-muted block mb-2">
            Order Number
          </label>
          <input name="orderId" type="text" placeholder="THH-XXXXXX" required className={inputCls} />
        </div>
        <div>
          <label className="text-[11px] tracking-[0.2em] uppercase font-semibold text-ink-muted block mb-2">
            Email Address
          </label>
          <input name="email" type="email" placeholder="email@example.com" required className={inputCls} />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="mt-2 bg-ink text-ivory text-[12px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-ink transition-colors duration-300 w-fit disabled:opacity-60"
        >
          {pending ? "Searching…" : "Track Order"}
        </button>
      </form>
    </div>
  );
}
