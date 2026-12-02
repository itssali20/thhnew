"use client";

import { useActionState } from "react";
import { createPromotion, type PromoState } from "@/actions/promotions";

const PROMO_TYPES = [
  { value: "PERCENTAGE_OFF", label: "% Off" },
  { value: "FREE_SHIPPING",  label: "Free Shipping" },
  { value: "BONUS_PRODUCT",  label: "Bonus Product" },
  { value: "BUNDLE",         label: "Bundle Offer" },
  { value: "CUSTOM",         label: "Custom" },
];

const fieldCls =
  "w-full border border-stone-200 bg-white px-4 py-3 text-[14px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 transition-colors";
const labelCls =
  "text-[11px] tracking-[0.2em] uppercase font-semibold text-stone-500 block mb-2";

export default function CreatePromoForm() {
  const [state, formAction, pending] = useActionState<PromoState, FormData>(
    createPromotion,
    undefined
  );

  return (
    <form action={formAction} className="flex flex-col gap-6">
      {state?.error && (
        <p className="text-[13px] font-medium text-red-600 border border-red-200 bg-red-50 px-4 py-3 rounded-lg">
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <label className={labelCls}>Title *</label>
          <input name="title" required placeholder="10% Off All Outdoor Lighting" className={fieldCls} />
        </div>
        <div>
          <label className={labelCls}>Badge * (short label)</label>
          <input name="badge" required placeholder="10% OFF" className={fieldCls} />
        </div>
      </div>

      <div>
        <label className={labelCls}>Description *</label>
        <textarea name="description" required rows={2} placeholder="Shop the full outdoor collection..." className={`${fieldCls} resize-none`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div>
          <label className={labelCls}>Promo Type</label>
          <select name="promoType" className={`${fieldCls} cursor-pointer`}>
            {PROMO_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Value (optional)</label>
          <input name="value" type="number" step="0.01" placeholder="10" className={fieldCls} />
          <p className="mt-1 text-[11px] text-stone-400">e.g. 10 for 10% off, 25 for $25 bonus</p>
        </div>
        <div>
          <label className={labelCls}>Week Of (Thursday date) *</label>
          <input name="weekOf" type="date" required className={fieldCls} />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="bg-stone-900 text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-8 py-4 rounded-lg hover:bg-amber-700 transition-colors w-fit disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create Promotion"}
      </button>
    </form>
  );
}
