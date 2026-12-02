"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";

/* ── Types ── */

interface CartItem {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  finish: string;
  finishOptions: string[];
  quantity: number;
}

/* ── Initial cart ── */

const INITIAL_CART: CartItem[] = [
  {
    id: "bubble-glass-wall-sconce",
    name: "Bubble Glass Exterior Wall Sconce",
    category: "Outdoor Lighting",
    price: 119,
    image: "/products/bubble-glass-wall-sconce/1.jpg",
    finish: "Matte Black",
    finishOptions: ["Matte Black", "Bronze"],
    quantity: 1,
  },
  {
    id: "landscape-path-light",
    name: "Landscape Path Light",
    category: "Landscape Lighting",
    price: 129,
    image: "/products/landscape-path-light/1.jpg",
    finish: "Matte Black",
    finishOptions: ["Matte Black", "Bronze"],
    quantity: 2,
  },
];

/* ── Chevron ── */

function ChevronDown() {
  return (
    <svg
      width="9"
      height="5"
      viewBox="0 0 9 5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M1 1l3.5 3L8 1" />
    </svg>
  );
}

/* ── Cart Item Row ── */

function CartItemRow({
  item,
  onUpdateQty,
  onUpdateFinish,
  onRemove,
  onSaveForLater,
}: {
  item: CartItem;
  onUpdateQty: (id: string, delta: number) => void;
  onUpdateFinish: (id: string, finish: string) => void;
  onRemove: (id: string) => void;
  onSaveForLater: (id: string) => void;
}) {
  return (
    <div className="flex gap-6 sm:gap-8 py-8">
      {/* Product image */}
      <div className="relative flex-shrink-0 w-[160px] sm:w-[200px] aspect-[4/3] overflow-hidden bg-night-card">
        <Image
          src={item.image}
          alt={item.name}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 160px, 200px"
        />
      </div>

      {/* Product info */}
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start gap-4">
          <div>
            <h3 className="font-serif text-xl sm:text-[22px] font-light text-warm-white tracking-wide leading-tight">
              {item.name.toUpperCase()}
            </h3>
            <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted mt-1.5">
              {item.category}
            </p>
          </div>
          <p className="text-[14px] font-light text-gold-soft flex-shrink-0">
            {formatPrice(item.price * item.quantity)}
          </p>
        </div>

        {/* Finish + Quantity */}
        <div className="flex flex-wrap items-end gap-6 mt-7">
          {/* Finish selector */}
          <div>
            <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted mb-2">
              Finish
            </p>
            <div className="relative">
              <select
                value={item.finish}
                onChange={(e) => onUpdateFinish(item.id, e.target.value)}
                className="border border-hairline bg-night-card py-2 pl-3 pr-8 text-[11px] font-light text-warm-white appearance-none cursor-pointer focus:outline-none focus:border-gold-soft transition-colors"
              >
                {item.finishOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-warm-muted">
                <ChevronDown />
              </div>
            </div>
          </div>

          {/* Quantity stepper */}
          <div>
            <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted mb-2">
              Quantity
            </p>
            <div className="flex items-center border border-hairline">
              <button
                type="button"
                onClick={() => onUpdateQty(item.id, -1)}
                disabled={item.quantity <= 1}
                aria-label="Decrease quantity"
                className="w-9 h-9 flex items-center justify-center text-warm-muted hover:text-warm-white transition-colors disabled:opacity-30"
              >
                <span className="text-[16px] leading-none select-none">−</span>
              </button>
              <span className="w-8 text-center text-[12px] font-light text-warm-white select-none">
                {String(item.quantity).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(item.id, 1)}
                aria-label="Increase quantity"
                className="w-9 h-9 flex items-center justify-center text-warm-muted hover:text-warm-white transition-colors"
              >
                <span className="text-[16px] leading-none select-none">+</span>
              </button>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-5 mt-6">
          <button
            type="button"
            onClick={() => onSaveForLater(item.id)}
            className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted underline underline-offset-2 hover:text-warm-white transition-colors"
          >
            Save for Later
          </button>
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="text-[11px] tracking-[0.24em] uppercase font-light hover:opacity-60 transition-opacity"
            style={{ color: "#B5533C" }}
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Trust badge icons ── */

function ShieldIcon() {
  return (
    <svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="#B89455" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 1L2 4.5v6C2 15.5 5.5 19.5 10 21c4.5-1.5 8-5.5 8-10.5v-6L10 1z" />
      <path d="M7 11l2 2 4-4" />
    </svg>
  );
}

function CraftIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#B89455" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 2.5l3 3-10 10H4.5v-3l10-10z" />
      <path d="M12.5 4.5l3 3" />
    </svg>
  );
}

function SupportIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#B89455" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 3a7 7 0 00-7 7v1h2v-1a5 5 0 0110 0v1h2v-1a7 7 0 00-7-7z" />
      <path d="M3 11v3a1 1 0 001 1h1v-5H4a1 1 0 00-1 1z" />
      <path d="M17 11v3a1 1 0 01-1 1h-1v-5h1a1 1 0 011 1z" />
      <path d="M10 17a2 2 0 002-2H8a2 2 0 002 2z" />
    </svg>
  );
}

function TrustBadge({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex-shrink-0 mt-0.5">{icon}</div>
      <div>
        <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-white mb-1">{title}</p>
        <p className="text-[13px] font-normal text-warm-muted leading-[1.75]">{description}</p>
      </div>
    </div>
  );
}

/* ── Order Summary ── */

function OrderSummary({ subtotal, taxes, total }: { subtotal: number; taxes: number; total: number }) {
  return (
    <div className="border border-hairline bg-night-soft p-6 lg:p-8">
      <h2 className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-white mb-5">
        Order Summary
      </h2>
      <div className="h-px bg-hairline mb-5" />

      <div className="space-y-4 mb-5">
        <div className="flex justify-between">
          <span className="text-[12px] font-light text-warm-muted">Subtotal</span>
          <span className="text-[12px] font-light text-warm-white">{formatPrice(subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[12px] font-light text-warm-muted">Shipping</span>
          <span className="text-[12px] font-light text-gold-soft uppercase tracking-[0.15em]">Free</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[12px] font-light text-warm-muted">Taxes</span>
          <span className="text-[12px] font-light text-warm-white">{formatPrice(taxes)}</span>
        </div>
      </div>

      <div className="h-px bg-hairline mb-5" />

      <div className="flex justify-between mb-7">
        <span className="text-[13px] font-light text-warm-white">Total</span>
        <span className="text-[14px] font-light text-warm-white">{formatPrice(total)}</span>
      </div>

      <Link
        href="/checkout"
        className="block w-full bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium py-4 text-center hover:bg-gold-soft transition-colors duration-300"
      >
        Proceed to Checkout
      </Link>

      <div className="mt-7 pt-6 border-t border-hairline space-y-5">
        <TrustBadge icon={<ShieldIcon />} title="Secure Checkout" description="Your transactions are protected by industry-leading encryption." />
        <TrustBadge icon={<CraftIcon />} title="Premium Craftsmanship" description="Every component is hand-finished by master artisans." />
        <TrustBadge icon={<SupportIcon />} title="Dedicated Support" description="Architectural consultants available for your installation." />
      </div>
    </div>
  );
}

/* ── Main CartContent ── */

export default function CartContent() {
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART);
  const [savedItems, setSavedItems] = useState<CartItem[]>([]);

  function updateQty(id: string, delta: number) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
      )
    );
  }

  function updateFinish(id: string, finish: string) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, finish } : item))
    );
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function saveForLater(id: string) {
    const item = items.find((i) => i.id === id);
    if (item) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      setSavedItems((prev) => [...prev, item]);
    }
  }

  function moveToCart(id: string) {
    const item = savedItems.find((i) => i.id === id);
    if (item) {
      setSavedItems((prev) => prev.filter((i) => i.id !== id));
      setItems((prev) => [...prev, item]);
    }
  }

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const taxes = Math.round(subtotal * 0.08 * 100) / 100;
  const total = subtotal + taxes;

  /* Empty cart */
  if (items.length === 0 && savedItems.length === 0) {
    return (
      <div className="text-center py-28">
        <p className="font-serif italic text-2xl text-warm-muted mb-7">Your cart is empty.</p>
        <Link
          href="/collections"
          className="inline-block border border-warm-white/30 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-8 py-4 hover:bg-warm-white hover:text-night transition-all duration-300"
        >
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_370px] gap-10 xl:gap-14 items-start">
      {/* LEFT: cart items */}
      <div>
        {items.map((item, i) => (
          <div key={item.id}>
            <CartItemRow
              item={item}
              onUpdateQty={updateQty}
              onUpdateFinish={updateFinish}
              onRemove={removeItem}
              onSaveForLater={saveForLater}
            />
            {i < items.length - 1 && <div className="h-px bg-hairline" />}
          </div>
        ))}

        {/* Saved for later */}
        {savedItems.length > 0 && (
          <div className="mt-10 pt-8 border-t border-hairline">
            <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted mb-7">
              Saved for Later
            </p>
            {savedItems.map((item, i) => (
              <div key={item.id}>
                <div className="flex gap-5 py-5">
                  <div className="relative flex-shrink-0 w-[110px] aspect-[4/3] overflow-hidden bg-night-card grayscale opacity-70">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover"
                      sizes="110px"
                    />
                  </div>
                  <div className="flex-1 min-w-0 opacity-70">
                    <p className="font-serif text-[15px] font-light text-warm-white">{item.name.toUpperCase()}</p>
                    <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted mt-1">{item.category}</p>
                    <p className="text-[12px] font-light text-warm-muted mt-2">{formatPrice(item.price)}</p>
                    <button
                      type="button"
                      onClick={() => moveToCart(item.id)}
                      className="mt-3 text-[11px] tracking-[0.24em] uppercase font-light text-warm-white underline underline-offset-2 hover:text-warm-muted transition-colors"
                    >
                      Move to Cart
                    </button>
                  </div>
                </div>
                {i < savedItems.length - 1 && <div className="h-px bg-hairline" />}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT: Order Summary (sticky) */}
      {items.length > 0 && (
        <aside className="lg:sticky lg:top-24">
          <OrderSummary subtotal={subtotal} taxes={taxes} total={total} />
        </aside>
      )}
    </div>
  );
}
