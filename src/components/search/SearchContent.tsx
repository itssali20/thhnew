"use client";

import { useState, useMemo, Dispatch, SetStateAction } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import {
  Category,
  SpaceSlug,
  CATEGORY_LABELS,
  SPACE_LABELS,
  Product,
} from "@/data/products";

type Sort = "newest" | "price-asc" | "price-desc" | "best-sellers";

/* ── Filter options ── */

const CATEGORY_OPTIONS = (Object.keys(CATEGORY_LABELS) as Category[]).map((c) => ({
  value: c,
  label: CATEGORY_LABELS[c],
}));

const SPACE_OPTIONS = (Object.keys(SPACE_LABELS) as SpaceSlug[]).map((s) => ({
  value: s,
  label: SPACE_LABELS[s],
}));

/* ── Filter Checkbox ── */

function FilterCheckbox({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex items-center gap-2.5 cursor-pointer group w-full text-left"
    >
      <span
        className={`w-3.5 h-3.5 border flex-shrink-0 flex items-center justify-center transition-colors duration-200 ${
          checked ? "bg-gold-soft border-gold-soft" : "border-hairline group-hover:border-warm-muted"
        }`}
      >
        {checked && (
          <svg
            width="8"
            height="6"
            viewBox="0 0 8 6"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M1 3l2 2 4-4" />
          </svg>
        )}
      </span>
      <span
        className={`text-[12px] font-light leading-none transition-colors duration-200 ${
          checked ? "text-warm-white" : "text-warm-muted group-hover:text-warm-white"
        }`}
      >
        {label}
      </span>
    </button>
  );
}

/* ── Product Card ── */

function SearchProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.id}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden bg-night-card mb-4">
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        {product.bestSeller && (
          <div className="absolute top-3 right-3 px-2.5 py-1 text-[11px] tracking-[0.22em] uppercase font-medium backdrop-blur-sm bg-gold-soft/90 text-night">
            Best Seller
          </div>
        )}
        {!product.bestSeller && product.isNew && (
          <div className="absolute top-3 right-3 px-2.5 py-1 text-[11px] tracking-[0.22em] uppercase font-light backdrop-blur-sm bg-night/80 border border-gold-soft/30 text-gold-soft">
            New
          </div>
        )}
      </div>
      <h3 className="font-serif text-[18px] font-light text-warm-white leading-snug mb-1.5 group-hover:text-gold-soft transition-colors duration-300">
        {product.name}
      </h3>
      <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted mb-2">
        {product.subcategoryLabel}
      </p>
      <p className="text-[13px] font-light text-gold-soft">{formatPrice(product.price)}</p>
    </Link>
  );
}

/* ── Toggle helper ── */

function toggle(setter: Dispatch<SetStateAction<string[]>>, value: string) {
  setter((prev) =>
    prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
  );
}

/* ── Main ── */

export default function SearchContent({ products }: { products: Product[] }) {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSpaces, setSelectedSpaces] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<Sort>("newest");
  const [query, setQuery] = useState("");

  // "Recently Viewed" is really just a best-sellers placeholder today, kept
  // derived from the same visible-products prop rather than the raw static
  // catalog, a deleted product must never appear here either.
  const recentlyViewed = useMemo(
    () =>
      products
        .filter((p) => p.bestSeller)
        .slice(0, 3)
        .map((p) => ({ id: p.id, name: p.name, image: p.image })),
    [products]
  );

  const filtered = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedCategories.length > 0) {
          const matches = selectedCategories.some((c) =>
            c === "smart" ? p.smart : p.category === c
          );
          if (!matches) return false;
        }
        if (
          selectedSpaces.length > 0 &&
          !p.spaces.some((s) => selectedSpaces.includes(s))
        )
          return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            p.subcategoryLabel.toLowerCase().includes(q) ||
            p.material.toLowerCase().includes(q) ||
            CATEGORY_LABELS[p.category].toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.price - b.price;
        if (sortBy === "price-desc") return b.price - a.price;
        if (sortBy === "best-sellers")
          return Number(b.bestSeller ?? false) - Number(a.bestSeller ?? false);
        return Number(b.isNew ?? false) - Number(a.isNew ?? false);
      });
  }, [products, selectedCategories, selectedSpaces, sortBy, query]);

  function clearFilters() {
    setSelectedCategories([]);
    setSelectedSpaces([]);
    setQuery("");
  }

  return (
    <>
      {/* ── Hero ── */}
      <section className="bg-night pt-20 pb-14 lg:pb-16 px-6 text-center">
        <p className="text-[11px] tracking-[0.24em] uppercase font-light text-gold-soft mb-5">
          Discover
        </p>
        <h1 className="font-serif text-4xl lg:text-[54px] font-light text-warm-white leading-[1.1] tracking-tight mb-5 max-w-xl mx-auto">
          Find Your Perfect Outdoor Light
        </h1>
        <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] max-w-lg mx-auto mb-10">
          Precision-engineered fixtures that transform patios, gardens and façades.
          Explore our curated range of luxury outdoor lighting, landscape systems and fans.
        </p>

        {/* Search input */}
        <div className="relative max-w-[320px] mx-auto">
          <input
            type="search"
            placeholder="Search fixtures, spaces, materials…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full border-b border-hairline bg-transparent py-2.5 pr-6 text-[12px] font-light text-warm-white placeholder:text-warm-muted/50 focus:outline-none focus:border-gold-soft transition-colors text-center"
          />
          <svg
            className="absolute right-0 top-1/2 -translate-y-1/2 text-warm-muted pointer-events-none"
            width="13"
            height="13"
            viewBox="0 0 13 13"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="5.5" cy="5.5" r="4" />
            <path d="M9 9l2.5 2.5" />
          </svg>
        </div>
      </section>

      {/* ── Filter Sidebar + Results ── */}
      <section className="bg-night px-6 lg:px-14 pb-20 lg:pb-28">
        <div className="max-w-[1440px] mx-auto flex gap-10 lg:gap-14 items-start">

          {/* Sidebar */}
          <aside className="w-[160px] lg:w-[178px] flex-shrink-0 hidden md:block sticky top-24 pt-1">
            {/* CATEGORY */}
            <div className="pb-7 mb-7 border-b border-hairline">
              <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-white mb-4">
                Collection
              </p>
              <div className="space-y-3">
                {CATEGORY_OPTIONS.map((opt) => (
                  <FilterCheckbox
                    key={opt.value}
                    label={opt.label}
                    checked={selectedCategories.includes(opt.value)}
                    onToggle={() => toggle(setSelectedCategories, opt.value)}
                  />
                ))}
              </div>
            </div>

            {/* SPACE */}
            <div>
              <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-white mb-4">
                Space
              </p>
              <div className="space-y-3">
                {SPACE_OPTIONS.map((opt) => (
                  <FilterCheckbox
                    key={opt.value}
                    label={opt.label}
                    checked={selectedSpaces.includes(opt.value)}
                    onToggle={() => toggle(setSelectedSpaces, opt.value)}
                  />
                ))}
              </div>
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1 min-w-0">
            {/* Sort bar */}
            <div className="flex justify-between items-center pb-5 mb-8 border-b border-hairline">
              <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted">
                Showing {filtered.length} Results
              </p>
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted hidden sm:inline">
                  Sort By
                </span>
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as Sort)}
                    className="appearance-none bg-transparent text-[11px] tracking-[0.24em] uppercase font-light text-warm-white pr-4 focus:outline-none cursor-pointer"
                  >
                    <option value="newest">Newest Arrival</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="best-sellers">Best Sellers</option>
                  </select>
                  <svg
                    className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none text-warm-white"
                    width="8"
                    height="5"
                    viewBox="0 0 8 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M1 1l3 3 3-3" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Product grid */}
            {filtered.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10 lg:gap-y-12">
                {filtered.map((product) => (
                  <SearchProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="py-28 text-center">
                <p className="font-serif italic text-xl text-warm-muted mb-6">
                  No results match your filters.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-white underline underline-offset-2 hover:text-warm-muted transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Best Sellers ── */}
      <section className="bg-night-soft py-14 lg:py-20 px-6 lg:px-14 border-t border-hairline">
        <div className="max-w-[1440px] mx-auto">
          <h2 className="font-serif text-[22px] lg:text-[26px] font-light text-warm-white mb-8 lg:mb-10">
            Best Sellers
          </h2>
          <div className="grid grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {recentlyViewed.map((item) => (
              <Link
                key={item.id}
                href={`/products/${item.id}`}
                className="group block"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-night-card mb-3 grayscale group-hover:grayscale-0 transition-all duration-500">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                    sizes="(max-width: 1024px) 33vw, 440px"
                  />
                </div>
                <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-white">
                  {item.name}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
