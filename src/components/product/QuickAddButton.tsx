"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addToCart } from "@/actions/cart";

type Tone = "light" | "dark";

const TONES: Record<Tone, string> = {
  light: "border-ink/15 text-ink hover:border-ink hover:bg-ink hover:text-warm-white",
  dark: "border-warm-white/20 text-warm-white hover:border-warm-white hover:bg-warm-white hover:text-ink",
};

/** One-tap add to bag for products that need no option choices. */
export default function QuickAddButton({
  slug,
  name,
  finish,
  tone = "light",
  className = "",
}: {
  slug: string;
  name: string;
  finish?: string;
  tone?: Tone;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [added, setAdded] = useState(false);
  const [error, setError] = useState(false);
  const router = useRouter();

  function add() {
    setError(false);
    startTransition(async () => {
      const res = await addToCart(slug, finish);
      if (res.needsAuth) {
        router.push(`/login?callbackUrl=/products/${slug}`);
        return;
      }
      if (!res.ok) {
        setError(true);
        return;
      }
      setAdded(true);
      window.dispatchEvent(new CustomEvent("cart:updated"));
      router.refresh();
      setTimeout(() => setAdded(false), 2400);
    });
  }

  const label = pending ? "Adding…" : added ? "Added to bag" : error ? "Try again" : "Add to bag";

  return (
    <button
      type="button"
      onClick={add}
      disabled={pending}
      aria-label={added ? `${name} added to bag` : `Add ${name} to bag`}
      aria-live="polite"
      className={`relative z-10 inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border px-3 text-[10px] font-semibold uppercase tracking-[0.14em] sm:px-5 sm:text-[11px] sm:tracking-[0.18em] transition-colors duration-300 disabled:opacity-60 ${TONES[tone]} ${className}`}
    >
      {added ? (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="m5 12 5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
        </svg>
      )}
      {label}
    </button>
  );
}
