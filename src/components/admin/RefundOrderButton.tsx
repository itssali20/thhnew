"use client";

import { useState, useTransition } from "react";
import { markOrderRefunded } from "@/actions/admin";

export default function RefundOrderButton({
  orderId,
  refunded,
}: {
  orderId: string;
  refunded: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  if (refunded) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.1em] uppercase font-semibold text-rose-600">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 14L4 9l5-5" />
          <path d="M4 9h11a5 5 0 015 5v1" />
        </svg>
        Refunded
      </span>
    );
  }

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await markOrderRefunded(orderId);
              setConfirming(false);
            })
          }
          className="text-[11px] tracking-[0.1em] uppercase font-semibold text-white bg-rose-600 hover:bg-rose-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
        >
          {pending ? "Refunding…" : "Confirm refund"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirming(false)}
          className="text-[11px] tracking-[0.1em] uppercase font-medium text-stone-400 hover:text-stone-700 transition-colors"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="text-[11px] tracking-[0.1em] uppercase font-semibold text-stone-500 hover:text-rose-600 border border-stone-200 hover:border-rose-300 px-3 py-1.5 rounded-lg transition-colors"
    >
      Mark Refunded
    </button>
  );
}
