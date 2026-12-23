"use client";

import { useState } from "react";
import Image from "next/image";
import type { Product, Finish, Spec } from "@/data/products";
import { hasCertificationSpec, variantLabel, variantOrderLabel } from "@/data/products";
import SpecsCard from "./SpecsCard";
import { formatPrice } from "@/lib/utils";
import type { ReactNode } from "react";
import AddToCartButton from "./AddToCartButton";
import ViewInArButton from "./ViewInArButton";
import WishlistButton from "./WishlistButton";
import AvailabilityBadge from "./AvailabilityBadge";
import Product3DViewer from "./Product3DViewer";
import ProductLightbox from "./ProductLightbox";
import SpecialOfferNotice from "./SpecialOfferNotice";
import MemberGate from "@/components/loyalty/MemberGate";
import type { VipTier } from "@prisma/client";
import type { SpecialOffer } from "@/lib/product-meta";

function TruckIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-gold-soft shrink-0">
      <rect x="1" y="3" width="15" height="13" rx="1" /><path d="M16 8h4l3 5v4h-7V8z" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  );
}
function ShieldIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-gold-soft shrink-0">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-gold-soft shrink-0">
      <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-night/70 text-warm-white">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
      </span>
    </span>
  );
}
function ZoomIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.35-4.35" />
      <path d="M11 8v6M8 11h6" />
    </svg>
  );
}

function CubeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2 3 7v10l9 5 9-5V7z" />
      <path d="m3 7 9 5 9-5M12 22V12" />
    </svg>
  );
}

export default function ProductConfigurator({
  product,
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
  showWarrantyBadge = true,
  showShippingBadge = true,
  showCheckoutBadge = true,
  productSpecs,
  shipsBy,
}: {
  product: Product;
  ratingBadge?: ReactNode;
  warrantyLabel?: string;
  availability?: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" | "PRE_ORDER" | "COMING_SOON" | "BACKORDERED";
  readyToShip?: boolean;
  /** Optional interactive WebGL view, becomes the first tile in the media strip. */
  viewer3D?: { image: string; glow: string };
  /** True when the product has an AR model, which adds the "View in AR" button. */
  hasAr?: boolean;
  specialOffer?: SpecialOffer;
  offerBadge?: "Open Box" | "Last Call";
  /**
   * Live admin-set base price, overrides the static catalog price. Only
   * applies when no variant has its own distinct price, a per-variant
   * discount isn't part of this, so a selected variant's own price still wins.
   */
  metaPrice?: number;
  metaComparePrice?: number | null;
  /**
   * Live admin-uploaded Overview photo + extra gallery shots, override the
   * static catalog's. Each variant's own size/wattage-specific photo (below)
   * is still static, there's no per-variant DB field for that yet.
   */
  metaImage?: string;
  metaGallery?: string[];
  /** Live admin-set finishes, override the static catalog's own, same
   * "DB wins only when set" rule as metaImage/metaGallery above. */
  metaFinishes?: Finish[];
  /** Product-level SKU, used whenever the selected option has no SKU of its own. */
  metaSku?: string | null;
  /** Heading above the option buttons, e.g. "Select Cable Length". Defaults to "Option". */
  variantHeading?: string | null;
  /** Explicit admin "ETL Listed" flag, OR'd with the specs-based check below. */
  metaIsCertified?: boolean;
  /** Per-product visibility for the three trust-badge icons, all shown by default. */
  showWarrantyBadge?: boolean;
  showShippingBadge?: boolean;
  showCheckoutBadge?: boolean;
  /** Product-level specs (admin overrides merged with the static catalog),
   * shown whenever the selected variant doesn't carry its own. */
  productSpecs?: Spec[];
  /** Pre-formatted "Ships by 07.27.26" label, already checked for expiry. */
  shipsBy?: string | null;
}) {
  const variants = product.variants ?? [];
  const gallery = metaGallery ?? product.gallery ?? [];
  const finishes = metaFinishes?.length ? metaFinishes : product.finishes;
  const [vi, setVi] = useState(0);
  const [finishIdx, setFinishIdx] = useState(0);
  // Tracks whether the shopper's last action was picking a thumbnail/variant
  // (in which case that photo wins) or picking a color (in which case the
  // color's own photo wins, even over the currently selected variant's).
  const [manualTile, setManualTile] = useState(false);

  const current = variants[vi];
  const selectedFinish = finishes?.[finishIdx];
  const basePrice = metaPrice ?? product.price;
  // An absolute per-option price replaces the base; a delta is an upcharge on
  // top of it. Neither set means the option simply costs the base price.
  const price =
    current?.price ?? (current?.priceDelta != null ? basePrice + current.priceDelta : basePrice);
  const baseCompare = metaComparePrice !== undefined ? metaComparePrice : product.comparePrice;
  const compareSource = current?.comparePrice ?? baseCompare;
  const compare = compareSource && compareSource > price ? compareSource : undefined;

  // Per-option SKU/stock when the admin set them, otherwise the product's own.
  const activeSku = current?.sku || metaSku || product.model;
  const variantStock = current?.stock;
  const effectiveAvailability =
    variantStock != null ? (variantStock > 0 ? availability : "OUT_OF_STOCK") : availability;
  const effectiveReadyToShip = variantStock != null ? variantStock > 0 && readyToShip : readyToShip;

  // The complete configuration, carried onto the cart line, the order, the
  // confirmation email, admin order detail and the Zoho line item.
  const cartFinish =
    [selectedFinish?.name, current && variantOrderLabel(current)].filter(Boolean).join(" · ") ||
    undefined;

  // Everything shown in the Specifications panel for the chosen option: its
  // admin-defined attributes first, then any specs the static catalog already
  // carried for that variant, deduped by label so nothing is listed twice.
  const variantSpecs: Spec[] = current
    ? [
        ...(current.attrs ?? []),
        ...(current.specs ?? []).filter(
          (s) => !(current.attrs ?? []).some((a) => a.label.toLowerCase() === s.label.toLowerCase())
        ),
      ]
    : [];

  // The single Specifications list: the chosen option's values first, then the
  // product-wide specs it doesn't already cover. Deduped by label so a spec
  // defined at both levels shows once, with the option's value winning.
  const mergedSpecs: Spec[] = [
    ...variantSpecs,
    ...(productSpecs ?? []).filter(
      (s) => !variantSpecs.some((v) => v.label.toLowerCase() === s.label.toLowerCase())
    ),
  ];

  const description = selectedFinish?.description || current?.description || product.shortDescription || product.description;

  // Certification badge shows for an explicit admin "ETL Listed" flag on the
  // product, or when the *selected* variant (or the product itself, if
  // variant-less) carries a verified Certification spec, never a blanket
  // claim across every product/variant.
  const isCertified =
    metaIsCertified || hasCertificationSpec(current?.specs) || (!current && hasCertificationSpec(product.specs));

  // Unified media strip: hero "Overview" + admin-uploaded gallery shots only.
  // No separate tile per variant, those photos aren't admin-editable here, so
  // showing them would diverge from what the admin panel actually controls.
  // The interactive 3D view is opt-in via the "View in 3D" button below,
  // never a tile in this strip, and never what loads by default.
  type Tile = {
    label: string;
    type: "image" | "video";
    src: string;
    rgb?: boolean;
  };
  const tiles: Tile[] = [
    { label: "Overview", type: "image", src: metaImage || product.image },
    ...gallery.map((src, i): Tile => ({ label: `View ${i + 1}`, type: "image", src })),
  ];
  const [mediaIdx, setMediaIdx] = useState(0);
  const [show3D, setShow3D] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const main = tiles[mediaIdx] ?? tiles[0];
  // A selected color's own photo wins over whatever tile/variant is active,
  // unless the shopper has since browsed the thumbnails/variants directly.
  const finishImage = !manualTile ? selectedFinish?.image : undefined;
  const heroType: "image" | "video" = finishImage ? "image" : main.type;
  const heroSrc = finishImage || main.src;

  function selectTile(idx: number) {
    setMediaIdx(idx);
    setShow3D(false);
    setManualTile(true);
  }
  function selectVariant(i: number) {
    setVi(i);
    setShow3D(false);
  }
  function selectFinish(i: number) {
    setFinishIdx(i);
    setManualTile(false);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[55fr_45fr] gap-10 lg:gap-14 items-start">
      {/* ── Left: media ── */}
      <div>
        <div
          className={`group relative w-full aspect-[4/5] overflow-hidden bg-night-card ${!show3D ? "cursor-zoom-in" : ""}`}
          onClick={() => !show3D && setLightboxOpen(true)}
        >
          {offerBadge && (
            <span
              className={`absolute top-3 left-3 z-10 text-[11px] tracking-[0.2em] uppercase font-semibold px-3 py-1.5 ${
                offerBadge === "Last Call" ? "bg-rose-900 text-rose-50" : "bg-gold-ink text-ivory"
              }`}
            >
              {offerBadge}
            </span>
          )}
          {show3D && viewer3D ? (
            <Product3DViewer
              key={viewer3D.image}
              src={viewer3D.image}
              glow={viewer3D.glow}
              alt={product.name}
              className="absolute inset-0 h-full w-full"
            />
          ) : heroType === "video" ? (
            <video key={heroSrc} src={heroSrc} controls autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <Image key={heroSrc} src={heroSrc} alt={product.name} fill className="object-contain" priority sizes="(max-width: 1024px) 100vw, 40vw" />
          )}
          {main.rgb && !finishImage && !show3D && (
            <span className="absolute left-3 top-3 rounded-full bg-night/80 px-3 py-1.5 text-[10px] tracking-[0.2em] uppercase font-medium text-gold-soft backdrop-blur-sm">
              RGBCW · Live
            </span>
          )}

          {/* View in 3D, the only way the interactive viewer appears. Centered
              and solid-filled (not a tucked-away corner chip) so it's the most
              visible thing on the image besides the product itself. */}
          {viewer3D && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShow3D((v) => !v);
              }}
              className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2.5 bg-gold-ink text-ivory px-6 py-3.5 text-[12px] tracking-[0.22em] uppercase font-semibold shadow-[0_10px_30px_rgba(0,0,0,0.4)] border border-gold-ink hover:bg-night hover:text-gold-soft hover:border-gold-soft transition-colors duration-300"
            >
              <CubeIcon />
              {show3D ? "Back to Photos" : "View in 3D"}
            </button>
          )}

          {/* Zoom affordance, only over photos/video, not the 3D viewer */}
          {!show3D && (
            <span className="pointer-events-none absolute bottom-4 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-night/70 text-warm-white opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <ZoomIcon />
            </span>
          )}
        </div>

        {/* Thumbnails: Overview + admin gallery shots */}
        <div className="mt-4 flex flex-row flex-wrap gap-2.5">
          {tiles.map((m, i) => (
            <button
              key={`${m.src}-${i}`}
              type="button"
              onClick={() => selectTile(i)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden bg-night-card ring-1 transition-all ${!show3D && mediaIdx === i ? "ring-gold-soft opacity-100" : "ring-transparent opacity-60 hover:opacity-90"}`}
            >
              {m.type === "video" ? (
                <>
                  <video src={m.src} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
                  <PlayIcon />
                </>
              ) : (
                <Image src={m.src} alt={m.label} fill className="object-contain" sizes="64px" />
              )}
            </button>
          ))}
        </div>

        {lightboxOpen && (
          <ProductLightbox
            media={tiles}
            index={mediaIdx}
            productName={product.name}
            onClose={() => setLightboxOpen(false)}
            onIndexChange={selectTile}
          />
        )}
      </div>

      {/* ── Right: details ── */}
      <div className="lg:pt-2 lg:pl-6 xl:pl-10">
        <h1 className="font-serif text-4xl lg:text-[52px] font-normal text-ink leading-[1.08] mb-2">
          {product.name}
        </h1>
        {product.subtitle && (
          <p className="text-[13px] tracking-[0.14em] uppercase font-medium text-gold-ink mb-3">
            {product.subtitle}
          </p>
        )}

        {ratingBadge}

        <p className="text-[16px] lg:text-[17px] font-normal text-ink-muted leading-[1.8] mb-7">
          {description}
        </p>

        <div className="h-px bg-line-light mb-7" />

        {/* Finish */}
        {finishes && finishes.length > 0 && (
          <div className="mb-7">
            <p className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink-muted mb-4">Finish</p>
            <div className="flex items-center gap-3">
              {finishes.map((finish, i) => (
                <button
                  key={finish.name}
                  title={finish.name}
                  onClick={() => selectFinish(i)}
                  aria-label={`Select ${finish.name} finish`}
                  className={`w-7 h-7 rounded-full transition-all duration-200 ${finishIdx === i ? "ring-2 ring-gold-ink ring-offset-2 ring-offset-ivory" : "hover:ring-1 hover:ring-ink-muted/40 hover:ring-offset-1 hover:ring-offset-ivory"}`}
                  style={{ backgroundColor: finish.color }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Variant selector */}
        {variants.length > 0 && (
          <div className="mb-7">
            <div className="flex items-center justify-between gap-4 mb-4">
              <p className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink-muted">
                {variantHeading?.trim() || "Option"}
              </p>
              <span className="text-[12px] font-medium text-ink text-right">
                {current && variantLabel(current)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {variants.map((v, i) => (
                <button
                  key={v.name}
                  type="button"
                  onClick={() => selectVariant(i)}
                  className={`px-4 py-2.5 text-[12px] tracking-[0.05em] font-semibold border transition-colors ${
                    vi === i
                      ? "border-gold-ink bg-gold-ink text-white"
                      : "border-line-light text-ink-muted hover:border-gold-ink/50 hover:text-ink"
                  }`}
                >
                  {variantLabel(v)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Price */}
        <div className="flex items-baseline gap-4 mb-4">
          <span className="text-[28px] font-medium text-gold-ink">{formatPrice(price)}</span>
          {compare && (
            <span className="text-[15px] font-light text-ink-dim line-through">{formatPrice(compare)}</span>
          )}
        </div>

        {/* Availability, with the SKU sharing the same row.
            A SKU is a reference number, not a specification, so it doesn't
            belong in the spec table; but on its own line it read as an
            orphan floating above Add to Cart. Pairing it with the stock
            status makes one tidy metadata row, and the separator only
            appears when both sides are present. */}
        <div className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-2">
          <AvailabilityBadge status={effectiveAvailability} readyToShip={effectiveReadyToShip} variant="light" shipsBy={shipsBy} />
          {activeSku && (
            <>
              <span aria-hidden className="text-line-light">·</span>
              <span className="text-[11px] tracking-[0.14em] uppercase font-light text-ink-dim">
                SKU <span className="font-medium text-ink-muted">{activeSku}</span>
              </span>
            </>
          )}
        </div>

        {specialOffer && (
          <SpecialOfferNotice
            isOpenBox={specialOffer.isOpenBox}
            openBoxCondition={specialOffer.openBoxCondition}
            isLastCall={specialOffer.isLastCall}
            note={specialOffer.note}
          />
        )}

        {/* Purchase controls */}
        <MemberGate minTier={product.minTier as VipTier | undefined}>
          <div className="mb-7 space-y-3">
            <AddToCartButton slug={product.id} finish={cartFinish} />
            <WishlistButton slug={product.id} />
            {hasAr && <ViewInArButton slug={product.id} name={product.name} />}
          </div>
        </MemberGate>

        {/* Trust badges */}
        <div className="border-t border-line-light pt-6 space-y-4">
          {isCertified && (
            <div className="flex items-center gap-3">
              <Image src="/etl-logo.png" alt="ETL Listed" width={36} height={36} className="flex-shrink-0 opacity-85" />
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase font-semibold text-ink">ETL Certified</p>
                <p className="text-[11px] font-light text-ink-dim mt-1">Safety tested &amp; listed</p>
              </div>
            </div>
          )}
          {(showWarrantyBadge || showShippingBadge || showCheckoutBadge) && (
            <div
              className={`grid gap-3 pt-1 ${
                [showWarrantyBadge, showShippingBadge, showCheckoutBadge].filter(Boolean).length === 1
                  ? "grid-cols-1"
                  : [showWarrantyBadge, showShippingBadge, showCheckoutBadge].filter(Boolean).length === 2
                  ? "grid-cols-2"
                  : "grid-cols-3"
              }`}
            >
              {showWarrantyBadge && (
                <div className="flex flex-col items-center gap-2 text-center">
                  <ShieldIcon />
                  <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink-muted leading-snug">{warrantyLabel}<br />Warranty</span>
                </div>
              )}
              {showShippingBadge && (
                <div className="flex flex-col items-center gap-2 text-center">
                  <TruckIcon />
                  <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink-muted leading-snug">Complimentary<br />Shipping</span>
                </div>
              )}
              {showCheckoutBadge && (
                <div className="flex flex-col items-center gap-2 text-center">
                  <LockIcon />
                  <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink-muted leading-snug">Secure<br />Checkout</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* One Specifications card, never two. The selected option's own
            values lead (they're what the shopper just chose), followed by the
            product-wide specs that option doesn't already state. */}
        <SpecsCard heading="Specifications" specs={mergedSpecs} />
      </div>
    </div>
  );
}
