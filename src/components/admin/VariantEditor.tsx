"use client";

import { useId, useState } from "react";
import ImageUploadField from "./ImageUploadField";
import { VARIANT_CATEGORIES, findVariantCategory } from "@/lib/variant-specs";

const labelCls = "block text-[11px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2";
const fieldCls =
  "w-full rounded-lg border border-stone-200 px-3 py-2 text-[14px] text-stone-800 focus:border-amber-700 focus:outline-none focus:ring-1 focus:ring-amber-700 transition-colors";

export type VariantAttr = { label: string; value: string };

export type VariantRow = {
  name: string;
  color?: string;
  price?: string;
  priceDelta?: string;
  comparePrice?: string;
  sku?: string;
  stock?: string;
  image?: string;
  description?: string;
  attrs?: VariantAttr[];
};

type Props = {
  /** Form field name, the resolved JSON array is submitted under this name. */
  name: string;
  mode: "color" | "size";
  defaultValue: VariantRow[];
  /** Filename prefix for uploaded variant photos. */
  imagePrefix: string;
  /** Selected specification field set, drives which fields each option offers. */
  category?: string | null;
};

/**
 * Admin-editable list of colour or option variants.
 *
 * For options, the button the customer clicks shows only the primary value
 * ("100 ft"), while the remaining specification fields render in the panel
 * below it on the product page. Fields come from the chosen product category,
 * so a transformer is never asked for a wire gauge.
 */
export default function VariantEditor({ name, mode, defaultValue, imagePrefix, category }: Props) {
  const [rows, setRows] = useState<VariantRow[]>(defaultValue);
  const [categoryId, setCategoryId] = useState<string>(category ?? "");
  const uid = useId();
  const activeCategory = findVariantCategory(categoryId);

  function update(i: number, patch: Partial<VariantRow>) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  /** Value for one category field, matched to the stored attribute by label. */
  function attrValue(row: VariantRow, label: string): string {
    return (row.attrs ?? []).find((a) => a.label.toLowerCase() === label.toLowerCase())?.value ?? "";
  }

  /** Writes a category field's value, keeping the category's own field order. */
  function setAttr(i: number, label: string, value: string) {
    setRows((prev) =>
      prev.map((r, idx) => {
        if (idx !== i) return r;
        const rest = (r.attrs ?? []).filter((a) => a.label.toLowerCase() !== label.toLowerCase());
        const next = value.trim() ? [...rest, { label, value }] : rest;
        // Keep the order the category defines, so the panel reads consistently.
        const order = activeCategory?.fields.map((f) => f.label.toLowerCase()) ?? [];
        next.sort((a, b) => order.indexOf(a.label.toLowerCase()) - order.indexOf(b.label.toLowerCase()));
        return { ...r, attrs: next };
      })
    );
  }

  function addRow() {
    setRows((prev) => [...prev, mode === "color" ? { name: "", color: "#1C1C1A" } : { name: "", attrs: [] }]);
  }

  function removeRow(i: number) {
    setRows((prev) => prev.filter((_, idx) => idx !== i));
  }

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(rows.filter((r) => r.name.trim() || (r.attrs ?? []).length))} />

      {mode === "size" && (
        <div className="mb-5">
          <label className={labelCls}>Specification Field Set</label>
          <input type="hidden" name="variantCategory" value={categoryId} />
          <div className="flex flex-wrap gap-2">
            {VARIANT_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryId(categoryId === c.id ? "" : c.id)}
                className={`rounded-lg border px-3.5 py-2 text-[12px] font-semibold transition-colors ${
                  categoryId === c.id
                    ? "border-amber-700 bg-amber-700 text-white"
                    : "border-stone-300 bg-white text-stone-600 hover:border-amber-700 hover:text-amber-700"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-stone-400">
            {activeCategory
              ? `Each option below is described by: ${activeCategory.fields.map((f) => f.label).join(", ")}.`
              : "Pick the kind of product this is. Each category has its own specification fields, so a transformer isn't asked for a wire gauge."}
          </p>
        </div>
      )}

      <div className="space-y-4">
        {rows.map((row, i) => (
          <div key={`${uid}-${i}`} className="rounded-xl border border-stone-200 p-4 space-y-4">
            <div className="flex items-start gap-4">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>
                    {mode === "color" ? "Color Name" : "Button Label"}
                  </label>
                  <input
                    value={row.name}
                    onChange={(e) => update(i, { name: e.target.value })}
                    placeholder={
                      mode === "color"
                        ? "Matte Black"
                        : activeCategory?.fields.find((f) => f.primary)?.placeholder
                          ? `${activeCategory.fields.find((f) => f.primary)!.placeholder}${
                              activeCategory.fields.find((f) => f.primary)!.unit ?? ""
                            }`
                          : "100 ft"
                    }
                    className={fieldCls}
                  />
                  {mode === "size" && (
                    <p className="mt-1 text-[11px] text-stone-400">
                      The only text on the button. Keep it short.
                    </p>
                  )}
                </div>
                {mode === "color" && (
                  <div>
                    <label className={labelCls}>Hex Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(row.color ?? "") ? row.color : "#1c1c1a"}
                        onChange={(e) => update(i, { color: e.target.value })}
                        className="h-9 w-11 shrink-0 rounded border border-stone-200 cursor-pointer"
                      />
                      <input
                        value={row.color ?? ""}
                        onChange={(e) => update(i, { color: e.target.value })}
                        placeholder="#1C1C1A"
                        className={`${fieldCls} font-mono`}
                      />
                    </div>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeRow(i)}
                className="mt-6 shrink-0 text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-400 hover:text-red-600 transition-colors"
              >
                Remove
              </button>
            </div>

            {mode === "size" && activeCategory && (
              <div className="rounded-lg bg-stone-50 border border-stone-200 p-3.5">
                <p className="text-[11px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-3">
                  {activeCategory.label} Specifications
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeCategory.fields.map((f) => (
                    <div key={f.label}>
                      <label className="block text-[11px] font-medium text-stone-500 mb-1.5">
                        {f.label}
                        {f.unit ? <span className="text-stone-400"> ({f.unit})</span> : null}
                      </label>
                      <input
                        value={attrValue(row, f.label)}
                        onChange={(e) => setAttr(i, f.label, e.target.value)}
                        placeholder={f.placeholder}
                        className={fieldCls}
                      />
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[12px] text-stone-500">
                  Button shows:{" "}
                  <span className="font-semibold text-stone-800">
                    {row.name.trim() ||
                      attrValue(row, activeCategory.fields.find((f) => f.primary)?.label ?? "") ||
                      "—"}
                  </span>
                  <span className="text-stone-400">
                    {" "}
                    · the rest appear in the specification panel below it.
                  </span>
                </p>
              </div>
            )}

            {mode === "size" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className={labelCls}>Price for this option</label>
                    <input
                      value={row.price ?? ""}
                      onChange={(e) => update(i, { price: e.target.value })}
                      placeholder="e.g. 149.00"
                      inputMode="decimal"
                      className={fieldCls}
                    />
                    <p className="mt-1 text-[11px] text-stone-400">Replaces the base price.</p>
                  </div>
                  <div>
                    <label className={labelCls}>Or add to base price</label>
                    <input
                      value={row.priceDelta ?? ""}
                      onChange={(e) => update(i, { priceDelta: e.target.value })}
                      placeholder="e.g. 20 for +$20"
                      inputMode="decimal"
                      className={fieldCls}
                    />
                    <p className="mt-1 text-[11px] text-stone-400">Upcharge. Ignored if a price is set.</p>
                  </div>
                  <div>
                    <label className={labelCls}>Compare-at price</label>
                    <input
                      value={row.comparePrice ?? ""}
                      onChange={(e) => update(i, { comparePrice: e.target.value })}
                      placeholder="Optional"
                      inputMode="decimal"
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Stock for this option</label>
                    <input
                      value={row.stock ?? ""}
                      onChange={(e) => update(i, { stock: e.target.value })}
                      placeholder="Blank = use product stock"
                      inputMode="numeric"
                      className={fieldCls}
                    />
                  </div>
                </div>

                <div className="sm:max-w-[320px]">
                  <label className={labelCls}>SKU for this option</label>
                  <input
                    value={row.sku ?? ""}
                    onChange={(e) => update(i, { sku: e.target.value })}
                    placeholder="Blank = use the product SKU"
                    className={fieldCls}
                  />
                </div>
              </>
            )}

            <ImageUploadField
              name={`__variant_image_${uid}_${i}`}
              label="Photo (optional)"
              defaultValue={row.image}
              prefix={imagePrefix}
              hint="Shown in place of the default photo when this option is selected."
              onChange={(url) => update(i, { image: url })}
            />

            <div>
              <label className={labelCls}>Description Override (optional)</label>
              <textarea
                value={row.description ?? ""}
                onChange={(e) => update(i, { description: e.target.value })}
                rows={2}
                placeholder="Shown in place of the default description when this option is selected."
                className={`${fieldCls} resize-none`}
              />
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addRow}
        className="mt-4 text-[12px] tracking-[0.14em] uppercase font-semibold text-amber-700 hover:text-stone-900 transition-colors"
      >
        + Add {mode === "color" ? "Color" : "Option"}
      </button>
    </div>
  );
}
