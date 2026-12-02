"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addToCart } from "@/actions/cart";
import { removeWishlistItem } from "@/actions/wishlist";

export default function WishlistItemActions({
  wishlistItemId,
  slug,
}: {
  wishlistItemId: string;
  slug: string;
}) {
  const [pending, startTransition] = useTransition();
  const [added, setAdded] = useState(false);
  const router = useRouter();

  return (
    <div className="flex items-center gap-6">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await addToCart(slug);
            if (res.ok) {
              setAdded(true);
              router.refresh();
              setTimeout(() => setAdded(false), 2000);
            }
          })
        }
        className={`text-[11px] tracking-[0.24em] uppercase font-light border-b pb-px transition-all duration-300 ${
          added
            ? "text-gold-soft border-gold-soft"
            : "text-warm-white border-warm-white hover:text-gold-soft hover:border-gold-soft"
        }`}
      >
        {added ? "Added to Bag" : "Add to Bag"}
      </button>

      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await removeWishlistItem(wishlistItemId);
          })
        }
        className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-dim hover:text-warm-white transition-colors disabled:opacity-50"
      >
        Remove
      </button>
    </div>
  );
}
