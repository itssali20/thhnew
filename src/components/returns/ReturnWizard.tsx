"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ReturnReason, ReturnResolution } from "@prisma/client";
import { createReturnRequest } from "@/actions/returns";
import { RETURN_REASONS, RESOLUTIONS } from "@/lib/returns";
import { formatPrice } from "@/lib/utils";

type Item = {
  orderItemId: string;
  name: string;
  image: string;
  finish: string | null;
  unitPrice: number;
  maxQty: number;
};

type Selected = Record<string, number>; // orderItemId → qty

const cardCls = "bg-white border border-line-light rounded-2xl p-6 lg:p-8 shadow-[0_4px_32px_rgba(40,30,15,0.06)]";

export default function ReturnWizard({
  orderNumber,
  items,
  deadline,
}: {
  orderNumber: string;
  items: Item[];
  deadline: string | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selected, setSelected] = useState<Selected>({});
  const [reason, setReason] = useState<ReturnReason | "">("");
  const [detail, setDetail] = useState("");
  const [resolution, setResolution] = useState<ReturnResolution | "">("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const chosen = useMemo(
    () => items.filter((i) => (selected[i.orderItemId] ?? 0) > 0),
    [items, selected]
  );
  const refundEstimate = useMemo(
    () => chosen.reduce((sum, i) => sum + i.unitPrice * selected[i.orderItemId], 0),
    [chosen, selected]
  );

  function toggle(item: Item) {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[item.orderItemId]) delete next[item.orderItemId];
      else next[item.orderItemId] = 1;
      return next;
    });
  }
  function setQty(item: Item, qty: number) {
    setSelected((prev) => ({ ...prev, [item.orderItemId]: Math.max(1, Math.min(item.maxQty, qty)) }));
  }

  function next() {
    setError(null);
    if (step === 1) {
      if (chosen.length === 0) return setError("Select at least one item to return.");
      setStep(2);
    } else if (step === 2) {
      if (!reason) return setError("Choose a reason for your return.");
      if (reason === "OTHER" && !detail.trim()) return setError("Please describe the reason.");
      setStep(3);
    }
  }

  function submit() {
    setError(null);
    if (!resolution) return setError("Choose how you'd like this resolved.");
    startTransition(async () => {
      const res = await createReturnRequest({
        orderNumber,
        reason: reason as ReturnReason,
        reasonDetail: detail.trim() || undefined,
        resolution: resolution as ReturnResolution,
        items: chosen.map((i) => ({ orderItemId: i.orderItemId, quantity: selected[i.orderItemId] })),
      });
      if (!res.ok) return setError(res.error);
      router.push(`/account/returns/${res.returnNumber}`);
    });
  }

  return (
    <div className="space-y-6">
      <Steps step={step} />

      {deadline && (
        <p className="text-[13px] text-ink-muted">
          Return window closes{" "}
          <span className="text-gold-ink font-medium">
            {new Date(deadline).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </span>
          .
        </p>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-[14px] px-4 py-3 rounded-lg">{error}</div>
      )}

      {/* Step 1, items */}
      {step === 1 && (
        <div className={cardCls}>
          <h2 className="font-serif text-2xl font-light text-ink mb-1">Which items?</h2>
          <p className="text-ink-muted text-[14px] mb-6">Select the items and quantities you want to return.</p>
          <div className="space-y-3">
            {items.map((item) => {
              const on = (selected[item.orderItemId] ?? 0) > 0;
              return (
                <div
                  key={item.orderItemId}
                  className={`flex items-center gap-4 rounded-xl border p-4 transition-colors ${on ? "border-gold-ink/50 bg-gold-ink/5" : "border-line-light"}`}
                >
                  <button
                    type="button"
                    onClick={() => toggle(item)}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${on ? "bg-gold-ink border-gold-ink text-white" : "border-ink/25 bg-white"}`}
                    aria-pressed={on}
                    aria-label={`Select ${item.name}`}
                  >
                    {on && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                    )}
                  </button>
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-ivory-soft">
                    <Image src={item.image} alt={item.name} fill className="object-cover" sizes="56px" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium text-ink truncate">{item.name}</p>
                    <p className="text-[12px] text-ink-muted">
                      {item.finish ? `${item.finish} · ` : ""}{formatPrice(item.unitPrice)} · up to {item.maxQty}
                    </p>
                  </div>
                  {on && item.maxQty > 1 && (
                    <div className="flex items-center gap-2 shrink-0">
                      <QtyBtn onClick={() => setQty(item, selected[item.orderItemId] - 1)} disabled={selected[item.orderItemId] <= 1}>−</QtyBtn>
                      <span className="w-6 text-center text-[14px] font-medium tabular-nums">{selected[item.orderItemId]}</span>
                      <QtyBtn onClick={() => setQty(item, selected[item.orderItemId] + 1)} disabled={selected[item.orderItemId] >= item.maxQty}>+</QtyBtn>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 2, reason */}
      {step === 2 && (
        <div className={cardCls}>
          <h2 className="font-serif text-2xl font-light text-ink mb-1">What&apos;s the reason?</h2>
          <p className="text-ink-muted text-[14px] mb-6">This helps us process your return faster.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {RETURN_REASONS.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setReason(r.value)}
                className={`text-left rounded-xl border px-4 py-3.5 text-[14px] transition-colors ${reason === r.value ? "border-gold-ink/60 bg-gold-ink/5 text-ink font-medium" : "border-line-light text-ink-muted hover:border-gold-ink/30"}`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="mt-5">
            <label htmlFor="detail" className="block text-[12px] tracking-[0.14em] uppercase font-semibold text-ink-muted mb-2">
              Add a note {reason === "OTHER" && <span className="text-gold-ink">*</span>}
            </label>
            <textarea
              id="detail"
              rows={3}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="Tell us a little more (optional)…"
              className="w-full bg-white border border-line-light rounded-lg px-4 py-3 text-[15px] text-ink placeholder-ink-dim focus:outline-none focus:border-gold-ink focus:ring-2 focus:ring-gold-ink/15 resize-none"
            />
          </div>
        </div>
      )}

      {/* Step 3, resolution */}
      {step === 3 && (
        <div className={cardCls}>
          <h2 className="font-serif text-2xl font-light text-ink mb-1">How should we make it right?</h2>
          <p className="text-ink-muted text-[14px] mb-6">Choose your preferred resolution.</p>
          <div className="space-y-2.5">
            {RESOLUTIONS.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setResolution(r.value)}
                className={`w-full text-left rounded-xl border px-5 py-4 transition-colors ${resolution === r.value ? "border-gold-ink/60 bg-gold-ink/5" : "border-line-light hover:border-gold-ink/30"}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[15px] font-medium text-ink">{r.label}</span>
                  {(r.value === "REFUND" || r.value === "STORE_CREDIT") && (
                    <span className="text-[14px] text-gold-ink font-medium shrink-0">{formatPrice(refundEstimate)}</span>
                  )}
                </div>
                <p className="text-[13px] text-ink-muted mt-1 leading-relaxed">{r.description}</p>
              </button>
            ))}
          </div>
          <div className="mt-6 rounded-xl bg-ivory-soft border border-line-light px-5 py-4">
            <p className="text-[13px] text-ink-muted leading-relaxed">
              Once approved, you&apos;ll get a <span className="text-ink font-medium">prepaid UPS return label</span> by
              email and in your account. Drop the package at any UPS location, refunds are issued after inspection.
            </p>
          </div>
        </div>
      )}

      {/* Nav */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => (step === 1 ? router.back() : setStep((s) => (s - 1) as 1 | 2))}
          className="text-[12px] tracking-[0.18em] uppercase font-medium text-ink-muted hover:text-ink transition-colors"
        >
          ← Back
        </button>
        {step < 3 ? (
          <button
            type="button"
            onClick={next}
            className="bg-ink text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-9 py-4 rounded-lg hover:bg-gold-ink transition-colors"
          >
            Continue
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="bg-gold-ink text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-9 py-4 rounded-lg hover:bg-ink disabled:opacity-50 transition-colors"
          >
            {pending ? "Submitting…" : "Submit Return"}
          </button>
        )}
      </div>
    </div>
  );
}

function Steps({ step }: { step: 1 | 2 | 3 }) {
  const labels = ["Items", "Reason", "Resolution"];
  return (
    <div className="flex items-center gap-2">
      {labels.map((label, i) => {
        const n = (i + 1) as 1 | 2 | 3;
        return (
          <div key={label} className="flex items-center gap-2">
            <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-semibold ${n < step ? "bg-gold-ink text-white" : n === step ? "bg-ink text-white" : "bg-line-light text-ink-muted"}`}>
              {n < step ? "✓" : n}
            </span>
            <span className={`text-[12px] tracking-[0.1em] uppercase font-medium ${n === step ? "text-ink" : "text-ink-muted"}`}>{label}</span>
            {n < 3 && <span className="w-6 h-px bg-line-light mx-1" />}
          </div>
        );
      })}
    </div>
  );
}

function QtyBtn({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-7 w-7 items-center justify-center rounded-full border border-line-light text-ink hover:border-gold-ink disabled:opacity-30 transition-colors"
    >
      {children}
    </button>
  );
}
