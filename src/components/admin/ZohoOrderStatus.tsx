"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { pushOrderToZohoManually } from "@/actions/admin-zoho";

export default function ZohoOrderStatus({
  orderId,
  synced,
  configured,
}: {
  orderId: string;
  synced: boolean;
  configured: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!configured) {
    return <span className="text-[11px] text-stone-300">N/A</span>;
  }

  if (synced) {
    return <span className="text-[11px] font-medium text-emerald-700">✓ Synced</span>;
  }

  return (
    <div className="space-y-1">
      {error && <p className="text-[10px] text-red-600 max-w-[140px]">{error}</p>}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await pushOrderToZohoManually(orderId);
            if (!res.ok) return setError(res.error ?? "Push failed.");
            router.refresh();
          })
        }
        className="text-[10px] tracking-[0.1em] uppercase font-semibold px-3 py-1.5 rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200 disabled:opacity-50"
      >
        {pending ? "Pushing…" : "Push to Zoho"}
      </button>
    </div>
  );
}
