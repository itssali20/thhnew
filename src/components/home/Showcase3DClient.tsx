"use client";

import { useState } from "react";
import Link from "next/link";
import Product3DViewer from "@/components/product/Product3DViewer";
import { formatPrice } from "@/lib/utils";

export type Showcase3DItem = {
  slug: string;
  name: string;
  series?: string;
  price: number;
  image: string;
  glow: string;
};

export default function Showcase3DClient({ items }: { items: Showcase3DItem[] }) {
  const [active, setActive] = useState(0);
  const current = items[active];
  if (!current) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-16 items-center">
      {/* Viewer, one WebGL canvas for the whole section, swapped on selection. */}
      <Product3DViewer
        key={current.slug}
        src={current.image}
        glow={current.glow}
        alt={current.name}
        className="w-full aspect-4/5 sm:aspect-square lg:aspect-4/5 border border-hairline"
      />

      {/* Selector */}
      <div>
        <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-soft mb-5">
          Explore in 3D
        </p>
        <h2 className="font-serif text-4xl lg:text-[52px] font-light text-white leading-[1.05] tracking-tight mb-6">
          See the light,
          <br />
          before it&apos;s yours.
        </h2>
        <p className="text-[15.5px] font-normal text-[#BAA994] leading-[1.8] max-w-md mb-9">
          Every fixture, rendered live and lit as it would be on your wall. Move your
          cursor across a piece to explore its form, and watch the light play across
          the lens.
        </p>

        <div className="border-t border-hairline">
          {items.map((item, i) => {
            const selected = i === active;
            return (
              <button
                key={item.slug}
                type="button"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                aria-current={selected}
                className={`group flex w-full items-center justify-between gap-5 border-b border-hairline py-3.5 text-left transition-colors duration-300 ${
                  selected ? "text-gold-soft" : "text-white hover:text-gold-soft/80"
                }`}
              >
                <span className="flex min-w-0 items-center gap-3.5">
                  <span
                    className={`h-px shrink-0 transition-all duration-300 ${
                      selected ? "w-7 bg-gold-soft" : "w-3 bg-white/25"
                    }`}
                  />
                  <span className="truncate text-[14px] font-light tracking-[0.02em]">
                    {item.name}
                  </span>
                </span>
                <span className="shrink-0 text-[12px] font-light tabular-nums text-warm-muted">
                  {formatPrice(item.price)}
                </span>
              </button>
            );
          })}
        </div>

        <Link
          href={`/products/${current.slug}`}
          className="mt-9 inline-flex items-center gap-3 bg-warm-white px-9 py-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-night transition-colors duration-300 hover:bg-gold-soft"
        >
          View {current.series ?? "Product"}
          <span aria-hidden>→</span>
        </Link>
      </div>
    </div>
  );
}
