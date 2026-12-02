"use client";

import { useState, useTransition } from "react";
import { blockCustomer, unblockCustomer } from "@/actions/admin";

export default function CustomerBlockControl({
  userId,
  blocked,
  blockedReason,
  blockedAt,
}: {
  userId: string;
  blocked: boolean;
  blockedReason: string | null;
  blockedAt: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (blocked) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 mb-2">
          <h2 className="text-[11px] tracking-[0.3em] uppercase font-semibold text-red-700">Blocked</h2>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const res = await unblockCustomer(userId);
                if (res?.error) setError(res.error);
              })
            }
            className="text-[11px] tracking-[0.1em] uppercase font-semibold text-white bg-red-700 hover:bg-red-800 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {pending ? "Unblocking…" : "Unblock"}
          </button>
        </div>
        {blockedReason && <p className="text-[13px] text-red-800 mb-1">{blockedReason}</p>}
        {blockedAt && (
          <p className="text-[11px] text-red-500">
            Blocked on {new Date(blockedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
          </p>
        )}
        {error && <p className="text-[11px] text-red-600 mt-2">{error}</p>}
      </div>
    );
  }

  return (
    <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
      <h2 className="text-[11px] tracking-[0.3em] uppercase font-semibold text-stone-400 mb-4">Account Standing</h2>
      {confirming ? (
        <div className="space-y-3">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (e.g. fraudulent chargeback, abusive behavior toward staff)…"
            rows={3}
            className="w-full rounded-lg border border-stone-200 px-3 py-2 text-[13px] text-stone-900 focus:outline-none focus:border-red-500"
          />
          {error && <p className="text-[11px] text-red-600">{error}</p>}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pending || !reason.trim()}
              onClick={() =>
                startTransition(async () => {
                  const res = await blockCustomer(userId, reason);
                  if (res?.error) {
                    setError(res.error);
                    return;
                  }
                  setConfirming(false);
                })
              }
              className="text-[11px] tracking-[0.1em] uppercase font-semibold text-white bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              {pending ? "Blocking…" : "Confirm Block"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setConfirming(false);
                setError(null);
              }}
              className="text-[11px] tracking-[0.1em] uppercase font-medium text-stone-400 hover:text-stone-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-[13px] text-stone-500 mb-4">
            Blocking prevents this customer from signing in or placing new orders.
          </p>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="text-[11px] tracking-[0.1em] uppercase font-semibold text-stone-500 hover:text-red-600 border border-stone-200 hover:border-red-300 px-4 py-2 rounded-lg transition-colors"
          >
            Block Customer
          </button>
        </>
      )}
    </div>
  );
}
