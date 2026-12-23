"use client";

import { useId, useMemo, useState } from "react";
import type { Product } from "@/data/products";
import type { ProductTaxonomyTags } from "@/lib/taxonomy";
import { toTileProduct, type CardMeta, type TileProduct } from "@/lib/product-tile";
import ProductTile from "./ProductTile";

// Mirrors KITCHEN_BATH_SLUG in @/lib/kitchen-bath, which is server-only.
const KITCHEN_BATH_SLUG = "kitchen-bath";

export type CategoryTabOption = { label: string; slug: string; children?: CategoryTabOption[] };
export type FacetOption = { label: string; slug: string };

const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "new", label: "Newest" },
  { id: "price-asc", label: "Price, low to high" },
  { id: "price-desc", label: "Price, high to low" },
] as const;
type SortId = (typeof SORTS)[number]["id"];

const featuredRank = (p: TileProduct) => Number(p.isFeatured) * 4 + Number(p.isBestSeller) * 2 + Number(p.isNew);

function sortProducts(items: TileProduct[], sort: SortId): TileProduct[] {
  const sorted = [...items];
  if (sort === "featured") sorted.sort((a, b) => featuredRank(b) - featuredRank(a));
  if (sort === "new") sorted.sort((a, b) => Number(b.isNew) - Number(a.isNew));
  if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
  return sorted;
}

function ChevronDown() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2">
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PillSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  const active = value !== options[0]?.value;
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-11 cursor-pointer appearance-none rounded-full pl-5 pr-10 text-[11px] font-semibold uppercase tracking-[0.14em] outline-none ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-gold-ink ${
          active ? "bg-ink text-warm-white ring-ink" : "bg-white text-ink ring-ink/12 hover:ring-ink/40"
        }`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-white text-ink">
            {o.label}
          </option>
        ))}
      </select>
      <span className={active ? "text-warm-white" : "text-ink"}>
        <ChevronDown />
      </span>
    </div>
  );
}

interface Props {
  products: Product[];
  /** Product ↔ taxonomy assignments, keyed by product.id (= DB Product.slug). */
  taxonomyMap: Record<string, ProductTaxonomyTags>;
  /** Admin-owned badge/availability meta per product.id. */
  metaMap: Record<string, CardMeta>;
  /** Live, admin-managed category tabs (excluding the built-in "All"). */
  categoryTabs: CategoryTabOption[];
  spaceOptions: FacetOption[];
  styleOptions: FacetOption[];
  initialCategory?: string;
  initialSub?: string;
  initialSubLabel?: string;
  initialSpace?: string;
  initialStyle?: string;
  initialCollection?: string;
  initialCollectionLabel?: string;
}

export default function ProductGrid({
  products,
  taxonomyMap,
  metaMap,
  categoryTabs,
  spaceOptions,
  styleOptions,
  initialCategory,
  initialSub,
  initialSubLabel,
  initialSpace,
  initialStyle,
  initialCollection,
  initialCollectionLabel,
}: Props) {
  const [active, setActive] = useState<string>(initialCategory ?? "all");
  const [space, setSpace] = useState<string>(initialSpace ?? "all");
  const [style, setStyle] = useState<string>(initialStyle ?? "all");
  const [productType, setProductType] = useState<string>(initialSub ?? "all");
  const [sort, setSort] = useState<SortId>("featured");

  const tiles = useMemo(
    () => products.map((p) => toTileProduct(p, metaMap[p.id])),
    [products, metaMap],
  );

  const visible = useMemo(() => {
    const filtered = tiles.filter((p) => {
      const tags = taxonomyMap[p.id];
      if (active !== "all" && !tags?.categorySlugs.includes(active)) return false;
      if (productType !== "all" && !tags?.categorySlugs.includes(productType)) return false;
      if (space !== "all" && !tags?.spaceSlugs.includes(space)) return false;
      if (style !== "all" && !tags?.styleSlugs.includes(style)) return false;
      if (initialCollection && !tags?.collectionSlugs.includes(initialCollection)) return false;
      return true;
    });
    return sortProducts(filtered, sort);
  }, [tiles, taxonomyMap, active, space, style, productType, initialCollection, sort]);

  const activeChildren = categoryTabs.find((t) => t.slug === active)?.children ?? [];
  const productTypeLabel =
    activeChildren.find((c) => c.slug === productType)?.label ??
    (productType !== "all" && productType === initialSub ? initialSubLabel : undefined);
  const contextLabel = productTypeLabel ?? initialCollectionLabel ?? null;
  const showSpaces = spaceOptions.length > 0 && active !== KITCHEN_BATH_SLUG;
  const filtersApplied = active !== "all" || space !== "all" || style !== "all" || productType !== "all";

  function selectCategory(slug: string) {
    setActive(slug);
    // A product type picked under another department can never match here.
    setProductType("all");
  }

  function reset() {
    setActive("all");
    setSpace("all");
    setStyle("all");
    setProductType("all");
  }

  const tabs = [{ label: "All", slug: "all" }, ...categoryTabs];

  return (
    <div>
      <div className="flex flex-col gap-5 px-2 lg:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Department"
            className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-ivory-soft p-1 ring-1 ring-line-light [scrollbar-width:none]"
          >
            {tabs.map((t) => (
              <button
                key={t.slug}
                type="button"
                role="tab"
                aria-selected={active === t.slug}
                aria-controls="catalog-grid"
                onClick={() => selectCategory(t.slug)}
                className={`whitespace-nowrap rounded-full px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors duration-300 sm:px-5 sm:text-[11px] sm:tracking-[0.16em] ${
                  active === t.slug ? "bg-ink text-warm-white" : "text-ink-muted hover:text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
            {visible.length} {visible.length === 1 ? "piece" : "pieces"}
            {contextLabel && <span className="text-gold-ink"> · {contextLabel}</span>}
          </p>
        </div>

        {activeChildren.length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="Product type">
            {[{ label: "All types", slug: "all" }, ...activeChildren].map((c) => (
              <button
                key={c.slug}
                type="button"
                aria-pressed={productType === c.slug}
                onClick={() => setProductType(c.slug)}
                className={`rounded-full px-4 py-2 text-[11px] font-medium transition-colors duration-300 ${
                  productType === c.slug
                    ? "bg-gold-bright text-ink"
                    : "bg-white text-ink-muted ring-1 ring-ink/10 hover:text-ink hover:ring-ink/30"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {showSpaces && (
            <PillSelect
              label="Room"
              value={space}
              onChange={setSpace}
              options={[{ value: "all", label: "All rooms" }, ...spaceOptions.map((s) => ({ value: s.slug, label: s.label }))]}
            />
          )}
          {styleOptions.length > 0 && (
            <PillSelect
              label="Style"
              value={style}
              onChange={setStyle}
              options={[{ value: "all", label: "All styles" }, ...styleOptions.map((s) => ({ value: s.slug, label: s.label }))]}
            />
          )}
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
            <PillSelect
              label="Sort by"
              value={sort}
              onChange={(v) => setSort(v as SortId)}
              options={SORTS.map((s) => ({ value: s.id, label: s.label }))}
            />
          </div>
        </div>
      </div>

      {visible.length > 0 ? (
        <ul id="catalog-grid" role="tabpanel" className="mt-8 grid grid-cols-2 gap-3 lg:mt-10 lg:grid-cols-4">
          {visible.map((p, i) => (
            <li key={p.id} className="animate-fade-in">
              <ProductTile product={p} priority={i < 4} showBestSeller />
            </li>
          ))}
        </ul>
      ) : (
        <div id="catalog-grid" role="tabpanel" className="mt-8 rounded-3xl bg-white px-6 py-24 text-center ring-1 ring-ink/6">
          <p className="font-serif text-[26px] font-light italic text-ink">Nothing matches this selection yet.</p>
          <p className="mt-2 text-[14px] text-ink-muted">Try another room or style, or see everything.</p>
          <button
            type="button"
            onClick={reset}
            className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-7 text-[11px] font-semibold uppercase tracking-[0.18em] text-warm-white transition-colors hover:bg-gold-ink"
          >
            Show everything
          </button>
        </div>
      )}
    </div>
  );
}
