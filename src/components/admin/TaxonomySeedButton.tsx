"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { runTaxonomySeed } from "@/actions/taxonomy";

/**
 * One-click import of the legacy hardcoded categories/spaces/collections (plus
 * a starter style list) and every existing product's current assignments.
 * Idempotent, safe to click again after adding more products to the static
 * catalog file.
 */
export default function TaxonomySeedButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setMessage(null);
            const res = await runTaxonomySeed();
            if (!res.ok) return setMessage(res.error);
            const r = res.result;
            setMessage(
              `+${r.categoriesCreated} categories · +${r.spacesCreated} spaces · +${r.collectionsCreated} collections · +${r.stylesCreated} styles · +${r.productLinksCreated} product links`
            );
            router.refresh();
          })
        }
        className="bg-white border border-stone-200 text-stone-700 text-[11px] tracking-[0.15em] uppercase font-medium px-5 py-2.5 rounded-lg hover:border-amber-700 hover:text-amber-700 transition-colors disabled:opacity-50"
      >
        {pending ? "Importing…" : "Import Legacy Categories"}
      </button>
      {message && <p className="text-[11px] text-stone-500 max-w-[320px] text-right">{message}</p>}
    </div>
  );
}
