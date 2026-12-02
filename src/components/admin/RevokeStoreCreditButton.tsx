"use client";

import { useState, useTransition } from "react";
import { revokeCustomerStoreCredit } from "@/actions/admin";

/** Compact "Revoke" control for a single store-credit history row, a confirm step inline, no modal. */
export default function RevokeStoreCreditButton({ storeCreditId }: { storeCreditId: string }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) {
    return <span className="text-[11px] font-semibold text-stone-400">Revoked</span>;
  }

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await revokeCustomerStoreCredit(storeCreditId);
              if (res?.error) {
                setError(res.error);
                setConfirming(false);
                return;
              }
              setDone(true);
            })
          }
          className="text-[11px] tracking-[0.08em] uppercase font-semibold text-white bg-rose-600 hover:bg-rose-700 px-2.5 py-1 rounded-md transition-colors disabled:opacity-50"
        >
          {pending ? "Revoking…" : "Confirm"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirming(false)}
          className="text-[11px] font-medium text-stone-400 hover:text-stone-700 transition-colors"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => { setConfirming(true); setError(null); }}
        className="text-[11px] tracking-[0.08em] uppercase font-semibold text-stone-400 hover:text-rose-600 transition-colors"
      >
        Revoke
      </button>
      {error && <span className="text-[10.5px] text-rose-600">{error}</span>}
    </span>
  );
}
