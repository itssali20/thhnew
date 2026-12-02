"use client";

import { useActionState, useState } from "react";
import { updateWarrantyTerm, type AdminState } from "@/actions/admin";

const inputCls =
  "w-full border border-stone-200 rounded-lg px-3.5 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700";
const labelCls =
  "block text-[10px] tracking-[0.14em] uppercase font-semibold text-stone-500 mb-1.5";

export default function WarrantyTermForm({
  productType,
  label,
  text,
}: {
  productType: string;
  label: string;
  text: string;
}) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(
    updateWarrantyTerm,
    undefined
  );

  const [labelValue, setLabelValue] = useState(label);
  const [textValue, setTextValue] = useState(text);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="productType" value={productType} />

      {state?.error && (
        <p className="text-[12px] text-red-600 border border-red-200 bg-red-50 px-3 py-2 rounded-lg">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="text-[12px] text-emerald-700 border border-emerald-200 bg-emerald-50 px-3 py-2 rounded-lg">
          Saved.
        </p>
      )}

      <div>
        <label className={labelCls}>Label</label>
        <input
          name="label"
          value={labelValue}
          onChange={(e) => setLabelValue(e.target.value)}
          placeholder="5-Year Warranty"
          required
          className={inputCls}
        />
      </div>

      <div>
        <label className={labelCls}>Coverage text</label>
        <textarea
          name="text"
          value={textValue}
          onChange={(e) => setTextValue(e.target.value)}
          rows={2}
          placeholder="5 years of coverage on defects in materials and workmanship. See product details and warranty terms."
          required
          className={inputCls}
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full bg-stone-900 hover:bg-stone-700 text-white text-[11px] tracking-[0.16em] uppercase font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
