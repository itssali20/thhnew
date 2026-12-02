"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { addDesignToCart } from "@/actions/design";

export default function AddTierToCart({
  projectId,
  tierKey,
  label = "Add Project to Cart",
}: {
  projectId: string;
  tierKey: string;
  label?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [count, setCount] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await addDesignToCart(projectId, tierKey);
            if (res.ok) setCount(res.count ?? 0);
          })
        }
        className="w-full bg-warm-white text-night text-[12px] tracking-[0.2em] uppercase font-medium py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
      >
        {pending ? "Adding…" : label}
      </button>
      {count !== null && (
        <p className="flex items-center gap-3 text-[13px] font-light text-warm-white">
          Added {count} items.
          <Link href="/cart" className="text-gold-soft underline underline-offset-2">View cart →</Link>
        </p>
      )}
    </div>
  );
}
