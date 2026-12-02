"use client";

import { useState } from "react";
import Image from "next/image";
import { formatPrice } from "@/lib/utils";

/* ── Types ── */

interface WishlistItem {
  id: string;
  name: string;
  category: string;
  material: string;
  price: number;
  image: string;
  badge: string | null;
}

/* ── Static data ── */

const INITIAL_ITEMS: WishlistItem[] = [
  {
    id: "bubble-glass-wall-sconce",
    name: "Bubble Glass Exterior Wall Sconce",
    category: "Outdoor Lighting",
    material: "Aluminum & Bubble Glass",
    price: 119,
    image: "/products/bubble-glass-wall-sconce/1.jpg",
    badge: "Best Seller",
  },
  {
    id: "modern-wall-fixture-rgbcw",
    name: "Modern RGBCW Outdoor Wall Fixture",
    category: "Smart Lighting",
    material: "Die-Cast Aluminum",
    price: 139,
    image: "/products/modern-wall-fixture-rgbcw/1.jpg",
    badge: null,
  },
  {
    id: "landscape-path-light",
    name: "Landscape Path Light",
    category: "Landscape Lighting",
    material: "Die-Cast Aluminum",
    price: 129,
    image: "/products/landscape-path-light/1.jpg",
    badge: null,
  },
  {
    id: "landscape-spot-light-12w",
    name: "12W RGBW Landscape Spot Light",
    category: "Landscape Lighting",
    material: "Die-Cast Aluminum",
    price: 89,
    image: "/products/landscape-spot-light-12w/1.jpg",
    badge: "New",
  },
];

/* ── Card ── */

function WishlistCard({
  item,
  onRemove,
  onAddToBag,
  isAdded,
}: {
  item: WishlistItem;
  onRemove: (id: string) => void;
  onAddToBag: (id: string) => void;
  isAdded: boolean;
}) {
  return (
    <article>
      {/* Image */}
      <div className="relative w-full aspect-[3/4] bg-night-card overflow-hidden mb-5 img-zoom">
        <Image
          src={item.image}
          alt={item.name}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 50vw"
        />

        {/* Limited edition / badge */}
        {item.badge && (
          <div className="absolute top-4 left-4 bg-night/80 backdrop-blur-sm border border-gold-soft/30 px-3 py-1.5">
            <span className="text-[11px] tracking-[0.24em] uppercase font-light text-gold-soft">
              {item.badge}
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <h3 className="font-serif text-[20px] lg:text-[22px] font-light text-warm-white leading-snug mb-1.5">
        {item.name}
      </h3>

      <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted mb-3">
        {item.category} · {item.material}
      </p>

      <p className="text-[14px] font-light text-gold-soft mb-5">
        {formatPrice(item.price)}
      </p>

      {/* Actions */}
      <div className="flex items-center gap-6">
        <button
          type="button"
          onClick={() => onAddToBag(item.id)}
          className={`text-[11px] tracking-[0.24em] uppercase font-light border-b pb-px transition-all duration-300 ${
            isAdded
              ? "text-gold-soft border-gold-soft"
              : "text-warm-white border-warm-white hover:text-gold-soft hover:border-gold-soft"
          }`}
        >
          {isAdded ? "Added to Bag" : "Add to Bag"}
        </button>

        <button
          type="button"
          onClick={() => onRemove(item.id)}
          className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted hover:text-warm-white transition-colors duration-200"
        >
          Remove
        </button>
      </div>
    </article>
  );
}

/* ── Main export ── */

export default function WishlistContent() {
  const [items, setItems] = useState<WishlistItem[]>(INITIAL_ITEMS);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  function removeItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function addToBag(id: string) {
    setAddedIds((prev) => new Set([...prev, id]));
    setTimeout(() => {
      setAddedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 2000);
  }

  /* Split into left/right columns by original order parity */
  const leftItems = items.filter((item) => {
    const idx = INITIAL_ITEMS.findIndex((w) => w.id === item.id);
    return idx % 2 === 0;
  });
  const rightItems = items.filter((item) => {
    const idx = INITIAL_ITEMS.findIndex((w) => w.id === item.id);
    return idx % 2 !== 0;
  });

  /* Only apply editorial stagger when both columns are populated */
  const applyStagger = leftItems.length > 0 && rightItems.length > 0;

  return (
    <div className="bg-night px-6 lg:px-14 pt-14 lg:pt-16 pb-24">
      <div className="max-w-[1440px] mx-auto">

        {/* ── Hero header ── */}
        <div className="mb-10 lg:mb-12">
          <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft mb-5">
            Your Workspace
          </p>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-7">
            <div>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] font-light text-warm-white leading-[1.08] tracking-tight mb-6">
                Saved for Later
              </h1>
              <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] max-w-[440px]">
                Curate a collection of inspiring pieces for future projects. A quiet space for your refined selections to rest until they find their place in your home.
              </p>
            </div>

            <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted whitespace-nowrap flex-shrink-0 pb-1">
              Items ({items.length})
            </p>
          </div>

          <div className="h-px bg-hairline" />
        </div>

        {/* ── Empty state ── */}
        {items.length === 0 && (
          <div className="py-24 text-center">
            <p className="font-serif italic text-xl text-warm-muted mb-8">
              Your wishlist is empty.
            </p>
            <a
              href="/collections"
              className="inline-block border border-warm-white/30 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-8 py-4 hover:bg-warm-white hover:text-night transition-all duration-300"
            >
              Explore Collection
            </a>
          </div>
        )}

        {/* ── Staggered 2-column grid ── */}
        {items.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 lg:gap-x-16 items-start">
            {/* Left column */}
            <div className="flex flex-col gap-20 lg:gap-24">
              {leftItems.map((item) => (
                <WishlistCard
                  key={item.id}
                  item={item}
                  onRemove={removeItem}
                  onAddToBag={addToBag}
                  isAdded={addedIds.has(item.id)}
                />
              ))}
            </div>

            {/* Right column, offset down for editorial stagger */}
            <div
              className={`flex flex-col gap-20 lg:gap-24 mt-10 transition-none ${
                applyStagger ? "md:mt-[260px] lg:mt-[300px]" : "md:mt-0"
              }`}
            >
              {rightItems.map((item) => (
                <WishlistCard
                  key={item.id}
                  item={item}
                  onRemove={removeItem}
                  onAddToBag={addToBag}
                  isAdded={addedIds.has(item.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
