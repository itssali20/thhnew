"use client";

import { useTransition } from "react";
import { removeWishlistItem } from "@/actions/wishlist";

export default function WishlistRemoveButton({ wishlistItemId, name }: { wishlistItemId: string; name: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`Remove ${name} from your wishlist`}
      onClick={() => startTransition(async () => void (await removeWishlistItem(wishlistItemId)))}
      className="flex size-10 items-center justify-center rounded-full bg-white/90 text-ink ring-1 ring-ink/10 backdrop-blur-sm transition-colors hover:bg-ink hover:text-warm-white disabled:opacity-50"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
        <path d="m6 6 12 12M18 6 6 18" />
      </svg>
    </button>
  );
}
