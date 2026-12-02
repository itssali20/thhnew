"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { syncZohoStockNow, resyncCatalogToZoho } from "@/actions/admin-zoho";

export default function ZohoSyncButton({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!configured) {
    return (
      <span
        title="Set ZOHO_CLIENT_ID / ZOHO_CLIENT_SECRET / ZOHO_REFRESH_TOKEN / ZOHO_ORG_ID to enable"
        className="text-[11px] tracking-[0.15em] uppercase font-medium text-stone-400 px-4 py-2.5"
      >
        Zoho not connected
      </span>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              setMessage(null);
              const res = await resyncCatalogToZoho();
              if (!res.ok) return setError(res.error);
              setMessage(
                `Catalog synced · ${res.dbCreated + res.dbUpdated} products · ${res.zohoEnsured} in Zoho · ${res.imagesUploaded} images${res.zohoFailed ? ` · ${res.zohoFailed} failed` : ""}`
              );
              router.refresh();
            })
          }
          className="bg-white border border-stone-200 text-stone-700 text-[11px] tracking-[0.15em] uppercase font-medium px-5 py-2.5 rounded-lg hover:border-amber-700 hover:text-amber-700 transition-colors disabled:opacity-50"
        >
          {pending ? "Working…" : "Sync Catalog to Zoho"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              setMessage(null);
              const res = await syncZohoStockNow();
              if (!res.ok) return setError(res.error);
              setMessage(`Matched ${res.matched} · Updated ${res.updated} · Unmatched ${res.unmatched}`);
              router.refresh();
            })
          }
          className="bg-white border border-stone-200 text-stone-700 text-[11px] tracking-[0.15em] uppercase font-medium px-5 py-2.5 rounded-lg hover:border-amber-700 hover:text-amber-700 transition-colors disabled:opacity-50"
        >
          {pending ? "Syncing…" : "Sync Stock Now"}
        </button>
      </div>
      {message && <p className="text-[11px] text-emerald-700 max-w-[320px] text-right">{message}</p>}
      {error && <p className="text-[11px] text-red-600 max-w-[320px] text-right">{error}</p>}
    </div>
  );
}
