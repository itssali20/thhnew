"use client";

import { useState, type ReactNode } from "react";
import type { VipTier } from "@prisma/client";
import type { Product, Finish, Spec } from "@/data/products";
import { hasCertificationSpec, variantLabel, variantOrderLabel } from "@/data/products";
import type { SpecialOffer } from "@/lib/product-meta";
import { formatPrice } from "@/lib/utils";
import MemberGate from "@/components/loyalty/MemberGate";
import AddToCartButton from "./AddToCartButton";
import AvailabilityBadge from "./AvailabilityBadge";
import ProductGallery from "./ProductGallery";
import ProductTrustBadges from "./ProductTrustBadges";
import SpecialOfferNotice from "./SpecialOfferNotice";
import SpecsCard from "./SpecsCard";
import ViewInArButton from "./ViewInArButton";
import WishlistButton from "./WishlistButton";

type Availability = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" | "PRE_ORDER" | "COMING_SOON" | "BACKORDERED";

function OptionHeading({ label, value }: { label: string; value?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">{label}</p>
      {value && <span className="text-right text-[13px] text-ink">{value}</span>}
    </div>
  );
}

/**
 * The product page's media and buy box. Every product renders through here,
 * with or without finishes and options, so price, stock, SKU and the cart
 * line always follow the shopper's current selection.
 */
export default function ProductConfigurator({
  product,
  categoryLabel,
  ratingBadge,
  warrantyLabel = "Limited",
  availability = "IN_STOCK",
  readyToShip = false,
  viewer3D,
  hasAr = false,
  specialOffer,
  offerBadge,
  metaPrice,
  metaComparePrice,
  metaImage,
  metaGallery,
  metaFinishes,
  metaSku,
  variantHeading,
  metaIsCertified = false,
  freeShippingEligible = false,
  showWarrantyBadge = true,
  showShippingBadge = true,
  showCheckoutBadge = true,
  productSpecs,
  shipsBy,
}: {
  product: Product;
  categoryLabel?: string;
  ratingBadge?: ReactNode;
  warrantyLabel?: string;
  availability?: Availability;
  readyToShip?: boolean;
  /** Optional interactive view, opened from the gallery's "View in 3D" button. */
  viewer3D?: { image: string; glow: string };
  /** True when the product has an AR model, which adds the "View in AR" button. */
  hasAr?: boolean;
  specialOffer?: SpecialOffer;
  offerBadge?: "Open Box" | "Last Call";
  /** Live admin-set base price; a selected option's own price still wins. */
  metaPrice?: number;
  metaComparePrice?: number | null;
  /** Live admin-uploaded overview photo and extra gallery shots. */
  metaImage?: string;
  metaGallery?: string[];
  /** Live admin-set finishes, used when the admin has entered any. */
  metaFinishes?: Finish[];
  /** Product-level SKU, used whenever the selected option has no SKU of its own. */
  metaSku?: string | null;
  /** Heading above the option buttons, e.g. "Select Cable Length". Defaults to "Option". */
  variantHeading?: string | null;
  /** Explicit admin "ETL Listed" flag, OR'd with the specs-based check below. */
  metaIsCertified?: boolean;
  freeShippingEligible?: boolean;
  showWarrantyBadge?: boolean;
  showShippingBadge?: boolean;
  showCheckoutBadge?: boolean;
  /** Product-level specs (admin overrides merged with the catalog), shown after the option's own. */
  productSpecs?: Spec[];
  /** Pre-formatted "Ships by 07.27.26" label, already checked for expiry. */
  shipsBy?: string | null;
}) {
  const variants = product.variants ?? [];
  const finishes = metaFinishes?.length ? metaFinishes : product.finishes;
  const [vi, setVi] = useState(0);
  const [finishIdx, setFinishIdx] = useState(0);
  // A picked finish shows its own photo until the shopper browses thumbnails.
  const [manualTile, setManualTile] = useState(false);

  const current = variants[vi];
  const selectedFinish = finishes?.[finishIdx];
  const basePrice = metaPrice ?? product.price;
  // An absolute per-option price replaces the base; a delta is an upcharge on it.
  const price = current?.price ?? (current?.priceDelta != null ? basePrice + current.priceDelta : basePrice);
  const baseCompare = metaComparePrice !== undefined ? metaComparePrice : product.comparePrice;
  const compareSource = current?.comparePrice ?? baseCompare;
  const compare = compareSource && compareSource > price ? compareSource : undefined;

  const activeSku = current?.sku || metaSku || product.model;
  const variantStock = current?.stock;
  const effectiveAvailability: Availability =
    variantStock != null ? (variantStock > 0 ? availability : "OUT_OF_STOCK") : availability;
  const effectiveReadyToShip = variantStock != null ? variantStock > 0 && readyToShip : readyToShip;

  // The full configuration, carried onto the cart line, order, emails and Zoho.
  const cartFinish = [selectedFinish?.name, current && variantOrderLabel(current)].filter(Boolean).join(" · ") || undefined;

  // The option's own attributes and specs first, then product-wide specs it
  // doesn't already state, deduped by label.
  const variantSpecs: Spec[] = current
    ? [
        ...(current.attrs ?? []),
        ...(current.specs ?? []).filter(
          (s) => !(current.attrs ?? []).some((a) => a.label.toLowerCase() === s.label.toLowerCase()),
        ),
      ]
    : [];
  const mergedSpecs: Spec[] = [
    ...variantSpecs,
    ...(productSpecs ?? []).filter((s) => !variantSpecs.some((v) => v.label.toLowerCase() === s.label.toLowerCase())),
  ];

  const description =
    selectedFinish?.description ||
    current?.description ||
    product.shortDescription ||
    product.description ||
    "Architectural lighting, engineered for precision and designed for spaces that demand character and restraint.";

  // ETL only for an explicit admin flag or a verified Certification spec on
  // the selected option (or the product, when it has no options).
  const isCertified =
    metaIsCertified ||
    hasCertificationSpec(current?.specs) ||
    (!current && hasCertificationSpec(productSpecs?.length ? productSpecs : product.specs));

  function selectFinish(i: number) {
    setFinishIdx(i);
    setManualTile(false);
  }

  return (
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <ProductGallery
          mainImage={metaImage || product.image}
          gallery={metaGallery ?? product.gallery ?? []}
          video={product.video}
          viewer3D={viewer3D}
          productName={product.name}
          offerBadge={offerBadge}
          featuredImage={!manualTile ? selectedFinish?.image : undefined}
          onSelect={() => setManualTile(true)}
        />
      </div>

      <div className="rounded-[28px] bg-white p-6 ring-1 ring-ink/6 sm:p-8 lg:sticky lg:top-28 lg:col-span-5 lg:p-10">
        {categoryLabel && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-ink">{categoryLabel}</p>
        )}
        <h1 className="mt-3 font-serif text-[clamp(2rem,3vw,3rem)] font-normal leading-[1.05] tracking-[-0.015em] text-ink">
          {product.name}
        </h1>
        {product.subtitle && (
          <p className="mt-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-muted">{product.subtitle}</p>
        )}
        <div className="mt-3">{ratingBadge}</div>

        <p className="mt-4 text-[15px] leading-[1.75] text-ink-muted">{description}</p>

        <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-serif text-[34px] leading-none text-ink">{formatPrice(price)}</span>
          {compare && (
            <>
              <s className="text-[15px] text-ink-dim">{formatPrice(compare)}</s>
              <span className="rounded-full bg-gold-bright px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink">
                Save {formatPrice(compare - price)}
              </span>
            </>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <AvailabilityBadge status={effectiveAvailability} readyToShip={effectiveReadyToShip} variant="light" shipsBy={shipsBy} />
          {activeSku && (
            <span className="text-[11px] uppercase tracking-[0.14em] text-ink-dim">
              SKU <span className="font-medium text-ink-muted">{activeSku}</span>
            </span>
          )}
        </div>

        {(finishes?.length || variants.length > 0) && <div className="my-7 h-px bg-line-light" />}

        {finishes && finishes.length > 0 && (
          <div className="mb-7">
            <OptionHeading label="Finish" value={selectedFinish?.name} />
            <div className="flex flex-wrap items-center gap-3">
              {finishes.map((finish, i) => (
                <button
                  key={finish.name}
                  type="button"
                  title={finish.name}
                  onClick={() => selectFinish(i)}
                  aria-label={`${finish.name} finish`}
                  aria-pressed={finishIdx === i}
                  className={`size-9 rounded-full ring-1 ring-ink/15 transition-all duration-200 ${
                    finishIdx === i ? "ring-2 ring-ink ring-offset-3 ring-offset-white" : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: finish.color }}
                />
              ))}
            </div>
          </div>
        )}

        {variants.length > 0 && (
          <div className="mb-7">
            <OptionHeading label={variantHeading?.trim() || "Option"} value={current && variantLabel(current)} />
            <div className="flex flex-wrap gap-2">
              {variants.map((v, i) => (
                <button
                  key={v.name}
                  type="button"
                  onClick={() => setVi(i)}
                  aria-pressed={vi === i}
                  className={`rounded-full px-4 py-2.5 text-[12px] font-semibold transition-colors duration-300 ${
                    vi === i ? "bg-ink text-warm-white" : "bg-ivory-soft text-ink-muted ring-1 ring-line-light hover:text-ink hover:ring-ink/30"
                  }`}
                >
                  {variantLabel(v)}
                </button>
              ))}
            </div>
          </div>
        )}

        {specialOffer && (
          <SpecialOfferNotice
            isOpenBox={specialOffer.isOpenBox}
            openBoxCondition={specialOffer.openBoxCondition}
            isLastCall={specialOffer.isLastCall}
            note={specialOffer.note}
          />
        )}

        <MemberGate minTier={product.minTier as VipTier | undefined}>
          <div className={`space-y-2.5 ${finishes?.length || variants.length ? "" : "mt-7"}`}>
            <AddToCartButton slug={product.id} finish={cartFinish} />
            <div className={`grid gap-2.5 ${hasAr ? "grid-cols-2" : "grid-cols-1"}`}>
              <WishlistButton slug={product.id} />
              {hasAr && <ViewInArButton slug={product.id} name={product.name} />}
            </div>
          </div>
        </MemberGate>

        <div className="mt-6">
          <ProductTrustBadges
            warrantyLabel={warrantyLabel}
            freeShipping={freeShippingEligible}
            certified={isCertified}
            showWarranty={showWarrantyBadge}
            showShipping={showShippingBadge}
            showCheckout={showCheckoutBadge}
          />
        </div>

        <SpecsCard heading="Specifications" specs={mergedSpecs} />
      </div>
    </div>
  );
}
