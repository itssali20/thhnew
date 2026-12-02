"use client";

import { useState, useTransition } from "react";
import { addCustomerStoreCredit, deductCustomerStoreCredit } from "@/actions/admin";

type Mode = "add" | "deduct";

export default function AdminCreditControl({ userId }: { userId: string }) {
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<Mode | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!mode) {
    return (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => { setMode("add"); setSuccess(null); setError(null); }}
          className="text-[11px] tracking-[0.1em] uppercase font-semibold text-emerald-700 hover:text-emerald-900 border border-emerald-200 hover:border-emerald-400 px-4 py-2 rounded-lg transition-colors"
        >
          + Add Store Credit
        </button>
        <button
          type="button"
          onClick={() => { setMode("deduct"); setSuccess(null); setError(null); }}
          className="text-[11px] tracking-[0.1em] uppercase font-semibold text-rose-700 hover:text-rose-900 border border-rose-200 hover:border-rose-400 px-4 py-2 rounded-lg transition-colors"
        >
          − Deduct Store Credit
        </button>
      </div>
    );
  }

  const isAdd = mode === "add";

  return (
    <div
      className={`${isAdd ? "bg-emerald-50/60 border-emerald-100" : "bg-rose-50/60 border-rose-100"} border rounded-xl p-5 space-y-3`}
    >
      <p
        className={`text-[11px] tracking-[0.2em] uppercase font-semibold ${isAdd ? "text-emerald-700" : "text-rose-700"}`}
      >
        {isAdd ? "Add Store Credit" : "Deduct Store Credit"}
      </p>
      <div className="grid grid-cols-[auto_1fr] gap-3 items-start">
        <div className="w-28">
          <label className="sr-only" htmlFor="credit-amount">Amount</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-stone-400">$</span>
            <input
              id="credit-amount"
              type="number"
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="50"
              className={`w-full rounded-lg border border-stone-200 pl-6 pr-2 py-2 text-[13px] text-stone-900 focus:outline-none ${isAdd ? "focus:border-emerald-500" : "focus:border-rose-500"}`}
            />
          </div>
        </div>
        <div>
          <label className="sr-only" htmlFor="credit-reason">Reason</label>
          <input
            id="credit-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isAdd
                ? "Reason (e.g. Happy Birthday gift, goodwill credit)…"
                : "Reason (e.g. issued in error, chargeback clawback)…"
            }
            className={`w-full rounded-lg border border-stone-200 px-3 py-2 text-[13px] text-stone-900 focus:outline-none ${isAdd ? "focus:border-emerald-500" : "focus:border-rose-500"}`}
          />
        </div>
      </div>

      {error && <p className="text-[11px] text-red-600">{error}</p>}
      {success && <p className="text-[11px] text-emerald-700">{success}</p>}

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pending || !amount || Number(amount) <= 0}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              const action = isAdd ? addCustomerStoreCredit : deductCustomerStoreCredit;
              const res = await action(userId, Number(amount), reason.trim());
              if (res?.error) {
                setError(res.error);
                return;
              }
              setSuccess(
                isAdd
                  ? `$${Number(amount).toFixed(2)} credit added.`
                  : `$${Number(amount).toFixed(2)} credit deducted.`
              );
              setAmount("");
              setReason("");
            })
          }
          className={`text-[11px] tracking-[0.1em] uppercase font-semibold text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50 ${isAdd ? "bg-emerald-700 hover:bg-emerald-800" : "bg-rose-700 hover:bg-rose-800"}`}
        >
          {pending ? (isAdd ? "Adding…" : "Deducting…") : "Confirm"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => { setMode(null); setError(null); }}
          className="text-[11px] tracking-[0.1em] uppercase font-medium text-stone-400 hover:text-stone-700 transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
