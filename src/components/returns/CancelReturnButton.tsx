"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelReturnRequest } from "@/actions/returns";

export default function CancelReturnButton({ returnNumber }: { returnNumber: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirm) {
    return (
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="text-[12px] tracking-[0.16em] uppercase font-medium text-ink-muted hover:text-red-600 transition-colors"
      >
        Cancel this return
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {error && <p className="text-[12px] text-red-600">{error}</p>}
      <div className="flex items-center gap-3">
        <span className="text-[13px] text-ink-muted">Cancel this return?</span>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await cancelReturnRequest(returnNumber);
              if (!res.ok) return setError(res.error ?? "Could not cancel.");
              router.refresh();
            })
          }
          className="text-[12px] tracking-[0.16em] uppercase font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
        >
          {pending ? "Canceling…" : "Yes, cancel"}
        </button>
        <button
          type="button"
          onClick={() => setConfirm(false)}
          className="text-[12px] tracking-[0.16em] uppercase font-medium text-ink-muted hover:text-ink"
        >
          Keep it
        </button>
      </div>
    </div>
  );
}
