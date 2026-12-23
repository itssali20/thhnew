"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleWishlist } from "@/actions/wishlist";

export default function WishlistButton({
  slug,
  initialWishlisted = false,
}: {
  slug: string;
  initialWishlisted?: boolean;
}) {
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleClick() {
    startTransition(async () => {
      const res = await toggleWishlist(slug);
      if (res.needsAuth) {
        router.push(`/login?callbackUrl=/products/${slug}`);
        return;
      }
      if (res.ok) setWishlisted(!!res.wishlisted);
    });
  }

  return (
    <button
      onClick={handleClick}
      disabled={pending}
      aria-pressed={wishlisted}
      className="flex h-12 w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-full text-[11px] font-semibold uppercase tracking-[0.16em] text-ink ring-1 ring-ink/20 transition-colors duration-300 hover:bg-ink hover:text-warm-white hover:ring-ink disabled:opacity-70"
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill={wishlisted ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={wishlisted ? "text-gold-soft" : ""}
        aria-hidden="true"
      >
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
      </svg>
      {wishlisted ? "Saved" : "Save"}
    </button>
  );
}
