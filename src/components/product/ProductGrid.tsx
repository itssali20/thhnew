"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/data/products";
import type { ProductTaxonomyTags } from "@/lib/taxonomy";
import ProductCard, { type CardMeta } from "./ProductCard";
import Reveal from "@/components/ui/Reveal";

// Mirrors KITCHEN_BATH_SLUG in @/lib/kitchen-bath, not imported directly:
// that module is server-only (it touches the database) and this is a client
// component, so the department slug is duplicated here as a plain string.
const KITCHEN_BATH_SLUG = "kitchen-bath";

export type CategoryTabOption = { label: string; slug: string; children?: CategoryTabOption[] };
export type SpaceOption = { label: string; slug: string };
export type StyleOption = { label: string; slug: string };

interface Props {
  products: Product[];
  /** Product ↔ taxonomy assignments, keyed by product.id (= DB Product.slug). */
  taxonomyMap: Record<string, ProductTaxonomyTags>;
  /** Admin-owned badge/availability meta per product.id. */
  metaMap: Record<string, CardMeta>;
  /** Live, admin-managed category tabs (excluding the built-in "All"). */
  categoryTabs: CategoryTabOption[];
  /** Live, admin-managed space chips. */
  spaceOptions: SpaceOption[];
  /** Live, admin-managed style chips. */
  styleOptions: StyleOption[];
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

  const activeTabLabel = categoryTabs.find((t) => t.slug === active)?.label;

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const tags = taxonomyMap[p.id];
      if (active !== "all" && !tags?.categorySlugs.includes(active)) return false;
      if (productType !== "all" && !tags?.categorySlugs.includes(productType)) return false;
      if (space !== "all" && !tags?.spaceSlugs.includes(space)) return false;
      if (style !== "all" && !tags?.styleSlugs.includes(style)) return false;
      if (initialCollection && !tags?.collectionSlugs.includes(initialCollection)) return false;
      return true;
    });
  }, [products, taxonomyMap, active, space, style, productType, initialCollection]);

  const activeChildren = categoryTabs.find((t) => t.slug === active)?.children ?? [];
  const productTypeLabel =
    activeChildren.find((c) => c.slug === productType)?.label ??
    (productType !== "all" && productType === initialSub ? initialSubLabel : undefined);
  const contextLabel = productTypeLabel ?? initialCollectionLabel ?? null;
  const spaceLabel = spaceOptions.find((s) => s.slug === initialSpace)?.label;

  const chip = (selected: boolean) =>
    `text-[11px] tracking-[0.22em] uppercase font-light px-4 py-2 border transition-colors duration-200 ${
      selected
        ? "border-gold-soft text-gold-soft"
        : "border-hairline text-white hover:text-gold-soft hover:border-gold-soft/50"
    }`;

  return (
    <div>
      {/* Active context line */}
      {(contextLabel || spaceLabel) && (
        <p className="text-center text-[11px] tracking-[0.24em] uppercase font-light text-gold-soft mb-8">
          {contextLabel}
          {contextLabel && spaceLabel ? " · " : ""}
          {spaceLabel ?? ""}
        </p>
      )}

      {/* Category filter tabs */}
      <div className="border-b border-hairline mb-10">
        <div className="flex flex-wrap justify-center gap-7 sm:gap-10 lg:gap-14">
          <button
            onClick={() => {
              setActive("all");
              setProductType("all");
            }}
            className={`whitespace-nowrap text-[11px] tracking-[0.3em] uppercase pb-5 border-b-[1.5px] -mb-px transition-colors duration-200 ${
              active === "all"
                ? "border-gold-soft text-gold-soft"
                : "border-transparent text-white hover:text-gold-soft"
            }`}
          >
            All
          </button>
          {categoryTabs.map((tab) => (
            <button
              key={tab.slug}
              onClick={() => {
                setActive(tab.slug);
                // A subcategory picked under a different department means
                // nothing here, leaving it set would silently zero results
                // with no visible cause (e.g. "shower-systems" carried over
                // onto Ceiling Fans).
                setProductType("all");
              }}
              className={`whitespace-nowrap text-[11px] tracking-[0.3em] uppercase pb-5 border-b-[1.5px] -mb-px transition-colors duration-200 ${
                active === tab.slug
                  ? "border-gold-soft text-gold-soft"
                  : "border-transparent text-white hover:text-gold-soft"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subcategory chips (Product Type), for departments that have them,
          today only Kitchen & Bath's six categories. */}
      {activeChildren.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2.5 mb-6">
          <button onClick={() => setProductType("all")} className={chip(productType === "all")}>All</button>
          {activeChildren.map((c) => (
            <button key={c.slug} onClick={() => setProductType(c.slug)} className={chip(productType === c.slug)}>
              {c.label}
            </button>
          ))}
        </div>
      )}

      {/* Room (space) filter chips. "Shop by Space" is a lighting-only facet
          (Patio, Garden, Kitchen the room, ...), it doesn't apply to Kitchen &
          Bath products (Kitchen Sinks, Shower Systems, ...), so it's hidden
          for that department rather than offering a filter that can never
          match anything selected under it. */}
      {spaceOptions.length > 0 && active !== KITCHEN_BATH_SLUG && (
        <div className="flex flex-wrap justify-center gap-2.5 mb-6">
          <button onClick={() => setSpace("all")} className={chip(space === "all")}>All Rooms</button>
          {spaceOptions.map((s) => (
            <button key={s.slug} onClick={() => setSpace(s.slug)} className={chip(space === s.slug)}>
              {s.label}
            </button>
          ))}
        </div>
      )}

      {/* "Shop by Style" chips, same admin-managed live list as Space. */}
      {styleOptions.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2.5 mb-10">
          <button onClick={() => setStyle("all")} className={chip(style === "all")}>All Styles</button>
          {styleOptions.map((s) => (
            <button key={s.slug} onClick={() => setStyle(s.slug)} className={chip(style === s.slug)}>
              {s.label}
            </button>
          ))}
        </div>
      )}

      {/* Result count */}
      <p className="text-center text-[18px] tracking-[0.24em] uppercase font-light text-warm-muted mb-10">
        {filtered.length} {filtered.length === 1 ? "Result" : "Results"}
        {active !== "all" && activeTabLabel ? ` · ${activeTabLabel}` : ""}
      </p>

      {/* Product grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8 lg:gap-x-8 lg:gap-y-12">
          {filtered.map((product, i) => (
            <Reveal key={`${active}-${space}-${product.id}`} delay={(i % 3) * 110}>
              <ProductCard product={product} meta={metaMap[product.id]} />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="py-24 text-center">
          <p className="font-serif italic text-xl text-warm-muted mb-6">
            No products match this selection yet.
          </p>
          <button
            type="button"
            onClick={() => {
              setActive("all");
              setSpace("all");
              setStyle("all");
              setProductType("all");
            }}
            className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-white underline underline-offset-2 hover:text-gold-soft transition-colors"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
