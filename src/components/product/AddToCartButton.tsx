"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addToCart } from "@/actions/cart";

export default function AddToCartButton({
  slug,
  finish,
}: {
  slug: string;
  finish?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [added, setAdded] = useState(false);
  const router = useRouter();

  function handleClick() {
    startTransition(async () => {
      const res = await addToCart(slug, finish);
      if (res.needsAuth) {
        router.push(`/login?callbackUrl=/products/${slug}`);
        return;
      }
      if (res.ok) {
        setAdded(true);
        // Tell the header cart badge to refresh + play its pop animation.
        window.dispatchEvent(new CustomEvent("cart:updated"));
        router.refresh();
        setTimeout(() => setAdded(false), 2500);
      }
    });
  }

  return (
    <button
      onClick={handleClick}
      disabled={pending}
      className="flex h-14 w-full items-center justify-center rounded-full bg-ink text-[12px] font-semibold uppercase tracking-[0.2em] text-warm-white transition-colors duration-300 hover:bg-gold-ink disabled:opacity-70"
    >
      {pending ? "Adding…" : added ? "Added to bag ✓" : "Add to bag"}
    </button>
  );
}
