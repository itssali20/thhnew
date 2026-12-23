"use client";

import { useTransition } from "react";
import { updateCartItem, removeCartItem } from "@/actions/cart";

export default function CartItemControls({ id, quantity }: { id: string; quantity: number }) {
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<unknown>) {
    startTransition(async () => {
      await action();
      window.dispatchEvent(new CustomEvent("cart:updated"));
    });
  }

  const step = "flex size-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-ivory-soft hover:text-ink disabled:opacity-40";

  return (
    <div className="flex items-center gap-5">
      <div className={`flex items-center rounded-full ring-1 ring-ink/15 ${pending ? "opacity-50" : ""}`}>
        <button
          type="button"
          aria-label="Decrease quantity"
          disabled={pending}
          onClick={() => run(() => updateCartItem(id, quantity - 1))}
          className={step}
        >
          <span aria-hidden className="select-none text-[16px] leading-none">−</span>
        </button>
        <span aria-live="polite" className="w-7 select-none text-center text-[13px] font-medium text-ink">
          {quantity}
        </span>
        <button
          type="button"
          aria-label="Increase quantity"
          disabled={pending}
          onClick={() => run(() => updateCartItem(id, quantity + 1))}
          className={step}
        >
          <span aria-hidden className="select-none text-[16px] leading-none">+</span>
        </button>
      </div>

      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => removeCartItem(id))}
        className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-dim underline-offset-4 transition-colors hover:text-ink hover:underline disabled:opacity-50"
      >
        Remove
      </button>
    </div>
  );
}
