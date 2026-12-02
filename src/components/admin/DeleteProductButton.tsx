"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteProduct } from "@/actions/admin";

export default function DeleteProductButton({ productId }: { productId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-[11px] tracking-[0.2em] uppercase font-semibold text-red-500 hover:text-red-700 transition-colors"
      >
        Delete Product
      </button>
    );
  }

  return (
    <div className="flex items-center gap-4 bg-red-50 border border-red-200 rounded-lg px-5 py-4">
      <span className="text-[13px] font-medium text-stone-700">Are you sure? This cannot be undone.</span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await deleteProduct(productId);
            router.push("/admin/products");
          })
        }
        className="text-[11px] tracking-[0.15em] uppercase font-semibold text-white bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Yes, delete"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="text-[11px] tracking-[0.15em] uppercase font-semibold text-stone-500 hover:text-stone-900 transition-colors"
      >
        Cancel
      </button>
    </div>
  );
}
