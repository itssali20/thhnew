"use client";

import { useActionState, useState } from "react";
import { updateShippingMessage, type AdminState } from "@/actions/admin";

const inputCls =
  "w-full border border-stone-200 rounded-lg px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700";
const labelCls =
  "block text-[11px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2";

export default function ShippingMessageForm({
  message,
  active,
}: {
  message: string;
  active: boolean;
}) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(
    updateShippingMessage,
    undefined
  );

  const [value, setValue] = useState(message);
  const [isActive, setIsActive] = useState(active);

  return (
    <form action={formAction} className="space-y-6 max-w-xl">
      {state?.error && (
        <p className="text-[13px] text-red-600 border border-red-200 bg-red-50 px-4 py-3 rounded-lg">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="text-[13px] text-emerald-700 border border-emerald-200 bg-emerald-50 px-4 py-3 rounded-lg">
          Saved, the shipping message is now live across the storefront.
        </p>
      )}

      <label className="flex items-center justify-between gap-4 bg-stone-50 border border-stone-200 rounded-lg px-5 py-4 cursor-pointer">
        <span>
          <span className="block text-[14px] font-semibold text-stone-900">
            Show this message
          </span>
          <span className="block text-[12px] text-stone-500 mt-0.5">
            When off, the default conservative copy is shown instead.
          </span>
        </span>
        <input
          type="checkbox"
          name="active"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="sr-only peer"
        />
        <span className="relative w-11 h-6 bg-stone-300 rounded-full peer-checked:bg-emerald-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:bg-white after:rounded-full after:transition-all peer-checked:after:translate-x-5" />
      </label>

      <div>
        <label className={labelCls}>Shipping message *</label>
        <input
          name="message"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Complimentary Standard Shipping on Eligible Orders"
          required
          className={inputCls}
        />
        <p className="text-[12px] text-stone-400 mt-1.5">
          Shown in the header announcement bar, homepage trust bar, cart,
          checkout, and shipping policy page.
        </p>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full bg-stone-900 hover:bg-stone-700 text-white text-[12px] tracking-[0.18em] uppercase font-semibold py-3.5 rounded-lg transition-colors disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save Message"}
      </button>
    </form>
  );
}
