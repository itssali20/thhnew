"use client";

import { useTransition } from "react";
import { togglePromotion } from "@/actions/promotions";

export default function TogglePromoButton({
  id,
  active,
}: {
  id: string;
  active: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      disabled={pending}
      onClick={() => startTransition(() => togglePromotion(id, !active))}
      className={`text-[11px] tracking-[0.15em] uppercase font-semibold px-4 py-2 rounded-lg transition-colors disabled:opacity-50 ${
        active
          ? "bg-red-50 text-red-600 hover:bg-red-100"
          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
      }`}
    >
      {pending ? "…" : active ? "Deactivate" : "Activate"}
    </button>
  );
}
