"use client";

import { useTransition } from "react";
import { updateCartItem, removeCartItem } from "@/actions/cart";

export default function CartItemControls({
  id,
  quantity,
}: {
  id: string;
  quantity: number;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-6 mt-5">
      <div className={`flex items-center border border-line-light rounded-lg ${pending ? "opacity-50" : ""}`}>
        <button
          type="button"
          aria-label="Decrease quantity"
          disabled={pending}
          onClick={() => startTransition(async () => { await updateCartItem(id, quantity - 1); })}
          className="w-9 h-9 flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
        >
          <span className="text-[16px] leading-none select-none">−</span>
        </button>
        <span className="w-8 text-center text-[12px] font-medium text-ink select-none">
          {String(quantity).padStart(2, "0")}
        </span>
        <button
          type="button"
          aria-label="Increase quantity"
          disabled={pending}
          onClick={() => startTransition(async () => { await updateCartItem(id, quantity + 1); })}
          className="w-9 h-9 flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
        >
          <span className="text-[16px] leading-none select-none">+</span>
        </button>
      </div>

      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(async () => { await removeCartItem(id); })}
        className="text-[11px] tracking-[0.24em] uppercase font-medium text-ink-dim hover:text-ink transition-colors disabled:opacity-50"
      >
        Remove
      </button>
    </div>
  );
}
