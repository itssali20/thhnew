"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getCartBadgeCount } from "@/actions/cart";

function BagIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

export default function CartBadge({ className = "" }: { className?: string }) {
  const [count, setCount] = useState<number | null>(null);
  const [pop, setPop] = useState(false);
  const prev = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      const c = await getCartBadgeCount();
      setCount(c);
      if (prev.current !== null && c > prev.current) {
        setPop(true);
        setTimeout(() => setPop(false), 500);
      }
      prev.current = c;
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    refresh();
    const onUpdate = () => refresh();
    window.addEventListener("cart:updated", onUpdate);
    return () => window.removeEventListener("cart:updated", onUpdate);
  }, [refresh]);

  return (
    <Link
      href="/cart"
      aria-label={`Cart${count ? ` (${count} items)` : ""}`}
      className={`relative hover:text-gold-soft transition-colors duration-300 ${pop ? "animate-cart-pop" : ""} ${className}`}
    >
      <BagIcon />
      {count !== null && count > 0 && (
        <span
          className={`absolute -top-2 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-gold-soft text-night text-[10px] font-semibold leading-none flex items-center justify-center tabular-nums shadow-[0_2px_6px_rgba(184,147,90,0.5)] ${pop ? "animate-cart-pop" : ""}`}
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
