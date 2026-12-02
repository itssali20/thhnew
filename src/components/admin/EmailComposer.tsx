"use client";

import { useActionState, useMemo, useState } from "react";
import { sendCustomerEmail, type SendEmailState } from "@/actions/admin-email";
import ImageUploadField from "@/components/admin/ImageUploadField";

type Customer = { id: string; name: string | null; email: string };
type Coupon = { code: string; percentOff: number };
type Mode = "selected" | "all" | "custom";

const inputCls =
  "w-full border border-stone-200 rounded-lg px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700";
const labelCls =
  "block text-[11px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2";

export default function EmailComposer({ customers, coupons }: { customers: Customer[]; coupons: Coupon[] }) {
  const [state, formAction, pending] = useActionState<SendEmailState, FormData>(
    sendCustomerEmail,
    undefined
  );

  const [mode, setMode] = useState<Mode>("selected");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.email.toLowerCase().includes(q) || (c.name ?? "").toLowerCase().includes(q)
    );
  }, [customers, query]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAllFiltered() {
    setSelected((prev) => {
      const next = new Set(prev);
      const allSelected = filtered.every((c) => next.has(c.id));
      filtered.forEach((c) => (allSelected ? next.delete(c.id) : next.add(c.id)));
      return next;
    });
  }

  return (
    <form action={formAction} className="grid grid-cols-1 xl:grid-cols-2 gap-10">
      {/* Compose */}
      <div className="space-y-6">
        <input type="hidden" name="mode" value={mode} />
        {mode === "selected" &&
          [...selected].map((id) => (
            <input key={id} type="hidden" name="customerIds" value={id} />
          ))}

        {state?.ok && (
          <p className="text-[13px] text-emerald-700 border border-emerald-200 bg-emerald-50 px-4 py-3 rounded-lg">
            Sent to {state.sent} of {state.total} recipient{state.total === 1 ? "" : "s"}
            {state.failed > 0 ? ` · ${state.failed} failed` : ""}.
          </p>
        )}
        {state && !state.ok && (
          <p className="text-[13px] text-red-600 border border-red-200 bg-red-50 px-4 py-3 rounded-lg">
            {state.error}
          </p>
        )}

        <div>
          <label className={labelCls}>Subject *</label>
          <input name="subject" required placeholder="A little something from THH Living" className={inputCls} />
        </div>

        <div>
          <label className={labelCls}>Headline (optional)</label>
          <input name="heading" placeholder="Shown large at the top of the email" className={inputCls} />
        </div>

        <div>
          <label className={labelCls}>Message *</label>
          <textarea
            name="message"
            required
            rows={9}
            placeholder={"Hi there,\n\nWrite your message here. Leave a blank line between paragraphs.\n\n, The THH Living Team"}
            className={`${inputCls} resize-y leading-relaxed`}
          />
          <p className="text-[12px] text-stone-400 mt-1.5">
            Plain text, blank lines become paragraphs. We wrap it in the THH Living branded template.
          </p>
        </div>

        <div>
          <ImageUploadField
            name="imageUrl"
            label="Image (optional)"
            prefix="email"
            hint="Shown below the headline, full width. JPG, PNG or WEBP."
          />
        </div>

        <div>
          <label className={labelCls}>Coupon (optional)</label>
          <select name="couponCode" defaultValue="" className={inputCls}>
            <option value="">No coupon</option>
            {coupons.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.percentOff}% off
              </option>
            ))}
          </select>
          <p className="text-[12px] text-stone-400 mt-1.5">
            {coupons.length === 0
              ? "No active coupons yet, create one under Marketing → Coupons."
              : "Shown as a code callout at the end of the email."}
          </p>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="w-full bg-stone-900 hover:bg-amber-700 text-white text-[12px] tracking-[0.18em] uppercase font-semibold py-3.5 rounded-lg transition-colors disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send Email"}
        </button>
      </div>

      {/* Recipients */}
      <div className="space-y-4">
        <p className={labelCls}>Recipients</p>

        <div className="flex gap-2">
          {(
            [
              ["selected", "Selected"],
              ["all", "All customers"],
              ["custom", "Custom emails"],
            ] as [Mode, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={`flex-1 text-center text-[12px] uppercase tracking-wider font-semibold py-2.5 rounded-lg border transition-colors ${
                mode === value
                  ? "border-amber-700 bg-amber-50 text-amber-700"
                  : "border-stone-200 text-stone-500 hover:bg-stone-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "all" && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 px-5 py-6 text-center">
            <p className="text-[15px] font-medium text-stone-900">
              {customers.length} customer{customers.length === 1 ? "" : "s"}
            </p>
            <p className="text-[13px] text-stone-500 mt-1">
              This message goes to every active (non-blocked) customer account.
            </p>
          </div>
        )}

        {mode === "custom" && (
          <div>
            <textarea
              name="customEmails"
              rows={8}
              placeholder={"one@example.com\ntwo@example.com, three@example.com"}
              className={`${inputCls} resize-y`}
            />
            <p className="text-[12px] text-stone-400 mt-1.5">
              Separate addresses with commas, spaces, or new lines.
            </p>
          </div>
        )}

        {mode === "selected" && (
          <div className="rounded-xl border border-stone-200 overflow-hidden">
            <div className="flex items-center gap-2 border-b border-stone-100 p-3">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name or email…"
                className={`${inputCls} py-2`}
              />
              <button
                type="button"
                onClick={toggleAllFiltered}
                className="shrink-0 text-[11px] uppercase tracking-wider font-semibold text-amber-700 hover:text-stone-900 px-3 py-2 whitespace-nowrap"
              >
                Toggle all
              </button>
            </div>

            <p className="px-4 py-2 text-[12px] text-stone-500 bg-stone-50 border-b border-stone-100">
              {selected.size} selected
            </p>

            <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
              {filtered.length === 0 ? (
                <p className="p-6 text-center text-[13px] text-stone-400">No customers match.</p>
              ) : (
                filtered.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-stone-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(c.id)}
                      onChange={() => toggle(c.id)}
                      className="h-4 w-4 accent-amber-700"
                    />
                    <span className="min-w-0">
                      <span className="block text-[14px] text-stone-900 truncate">{c.name ?? "N/A"}</span>
                      <span className="block text-[12px] text-stone-500 truncate">{c.email}</span>
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
