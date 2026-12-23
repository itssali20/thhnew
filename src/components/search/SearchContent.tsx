"use client";

import { useEffect, useMemo, useState } from "react";
import { CATEGORY_LABELS, SPACE_LABELS, type Category, type Product, type SpaceSlug } from "@/data/products";
import { toTileProduct, type CardMeta, type TileProduct } from "@/lib/product-tile";
import PageHero from "@/components/layout/PageHero";
import ProductTile from "@/components/product/ProductTile";
import PillSelect from "@/components/ui/PillSelect";

type Sort = "relevance" | "new" | "price-asc" | "price-desc";

const SORTS: { value: Sort; label: string }[] = [
  { value: "relevance", label: "Best match" },
  { value: "new", label: "Newest" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
];

const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];
const SPACES = Object.keys(SPACE_LABELS) as SpaceSlug[];
const POPULAR = ["Wall sconce", "Landscape", "Pendant", "Table lamp", "Ceiling fan", "RGB"];

type Entry = { product: Product; tile: TileProduct; haystack: string };

/** Every word of the query must appear somewhere in the product's searchable text. */
function matches(entry: Entry, words: string[]): boolean {
  return words.every((w) => entry.haystack.includes(w));
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export default function SearchContent({
  products,
  metaMap,
  initialQuery,
}: {
  products: Product[];
  metaMap: Record<string, CardMeta>;
  initialQuery: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<string>("all");
  const [space, setSpace] = useState<string>("all");
  const [sort, setSort] = useState<Sort>("relevance");

  // Keeps the address shareable (/search?q=...) without a server round trip.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set("q", query.trim());
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }, [query]);

  const entries = useMemo<Entry[]>(
    () =>
      products.map((p) => ({
        product: p,
        tile: toTileProduct(p, metaMap[p.id]),
        haystack: [p.name, p.subtitle, p.subcategoryLabel, p.material, p.series, CATEGORY_LABELS[p.category], ...p.spaces.map((s) => SPACE_LABELS[s])]
          .filter(Boolean)
          .join(" ")
          .toLowerCase(),
      })),
    [products, metaMap],
  );

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const list = entries.filter((e) => {
      const p = e.product;
      if (category === "smart" ? !p.smart : category !== "all" && p.category !== category) return false;
      if (space !== "all" && !p.spaces.includes(space as SpaceSlug)) return false;
      return matches(e, words);
    });
    const tiles = list.map((e) => e.tile);
    if (sort === "new") tiles.sort((a, b) => Number(b.isNew) - Number(a.isNew));
    if (sort === "price-asc") tiles.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") tiles.sort((a, b) => b.price - a.price);
    if (sort === "relevance" && words.length) {
      const inName = (t: TileProduct) => Number(words.every((w) => t.name.toLowerCase().includes(w)));
      tiles.sort((a, b) => inName(b) - inName(a));
    }
    return tiles;
  }, [entries, category, space, sort, query]);

  const bestSellers = useMemo(() => entries.filter((e) => e.tile.isBestSeller).slice(0, 4).map((e) => e.tile), [entries]);
  const filtersApplied = category !== "all" || space !== "all" || query.trim() !== "";

  function reset() {
    setQuery("");
    setCategory("all");
    setSpace("all");
  }

  return (
    <>
      <PageHero
        size="compact"
        eyebrow="Search"
        title={
          <>
            Find your <em>light.</em>
          </>
        }
        image="/scenes/entryway.jpg"
        crumbs={[{ label: "Home", href: "/" }, { label: "Search" }]}
        actions={
          <div className="w-full max-w-2xl">
            <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
              <label htmlFor="site-search" className="sr-only">
                Search products
              </label>
              <SearchIcon className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-ink-muted" />
              <input
                id="site-search"
                type="search"
                autoFocus={!initialQuery}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Sconces, landscape, brushed gold…"
                className="h-16 w-full rounded-full bg-warm-white pl-15 pr-6 text-[16px] text-ink outline-none ring-2 ring-transparent transition placeholder:text-ink-dim focus:ring-gold-bright [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 h-10 -translate-y-1/2 rounded-full px-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted transition-colors hover:bg-ivory-soft hover:text-ink"
                >
                  Clear
                </button>
              )}
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-warm-white/55">Popular</span>
              {POPULAR.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="rounded-full border border-warm-white/20 px-3.5 py-1.5 text-[12px] text-warm-white/85 transition-colors hover:border-gold-bright hover:text-gold-bright"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        }
      />

      <section aria-label="Search results" className="bg-ivory text-ink">
        <div className="mx-auto max-w-400 px-3 py-16 sm:px-4 lg:py-20">
          <div className="flex flex-col gap-5 px-2 lg:px-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div
                role="group"
                aria-label="Collection"
                className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-ivory-soft p-1 ring-1 ring-line-light scrollbar-none"
              >
                {[{ value: "all", label: "All" }, ...CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))].map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    aria-pressed={category === c.value}
                    onClick={() => setCategory(c.value)}
                    className={`whitespace-nowrap rounded-full px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors duration-300 sm:px-5 sm:text-[11px] sm:tracking-[0.16em] ${
                      category === c.value ? "bg-ink text-warm-white" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <p aria-live="polite" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
                {results.length} {results.length === 1 ? "result" : "results"}
                {query.trim() && <span className="normal-case tracking-normal text-ink"> for “{query.trim()}”</span>}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PillSelect
                label="Room"
                value={space}
                onChange={setSpace}
                options={[{ value: "all", label: "All rooms" }, ...SPACES.map((s) => ({ value: s, label: SPACE_LABELS[s] }))]}
              />
              {filtersApplied && (
                <button
                  type="button"
                  onClick={reset}
                  className="h-11 rounded-full px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
                >
                  Clear all
                </button>
              )}
              <div className="ml-auto">
                <PillSelect label="Sort by" value={sort} onChange={(v) => setSort(v as Sort)} options={SORTS} />
              </div>
            </div>
          </div>

          {results.length > 0 ? (
            <ul className="mt-8 grid grid-cols-2 gap-3 lg:mt-10 lg:grid-cols-4">
              {results.map((p, i) => (
                <li key={p.id} className="animate-fade-in">
                  <ProductTile product={p} priority={i < 4} showBestSeller />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-8 rounded-3xl bg-white px-6 py-20 text-center ring-1 ring-ink/6">
              <p className="font-serif text-[26px] font-light italic">Nothing matches that just yet.</p>
              <p className="mt-2 text-[14px] text-ink-muted">Try a broader word, another room, or start from our best sellers below.</p>
              <button
                type="button"
                onClick={reset}
                className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.18em] text-warm-white transition-colors hover:bg-gold-ink"
              >
                Clear search
              </button>
            </div>
          )}

          {results.length === 0 && bestSellers.length > 0 && (
            <div className="mt-20">
              <h2 className="mb-8 px-2 font-serif text-[clamp(2rem,3.6vw,3.25rem)] font-light leading-[1.04] lg:px-6">
                Best sellers
              </h2>
              <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {bestSellers.map((p) => (
                  <li key={p.id}>
                    <ProductTile product={p} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
