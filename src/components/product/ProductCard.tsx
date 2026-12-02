import Image from "next/image";
import Link from "next/link";
import type { VipTier } from "@prisma/client";
import { Product } from "@/data/products";
import { formatPrice } from "@/lib/utils";
import { TIER_META } from "@/lib/loyalty-constants";
import AvailabilityBadge from "./AvailabilityBadge";

/** Admin-owned display meta for a card, overrides the static flags when present. */
export type CardMeta = {
  isNew: boolean;
  bestSeller: boolean;
  availability: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" | "PRE_ORDER" | "COMING_SOON" | "BACKORDERED";
  specialOffer?: {
    isOpenBox: boolean;
    isLastCall: boolean;
    isThursdaySale?: boolean;
  };
  /** Live admin-set price, overrides the static catalog price when present. */
  price?: number;
  comparePrice?: number | null;
  /** Live admin-uploaded photo + alt text, override the static catalog's when present. */
  image?: string;
  imageAltText?: string | null;
};

export default function ProductCard({ product, meta }: { product: Product; meta?: CardMeta }) {
  const exclusive = product.minTier && product.minTier !== "MEMBER";
  const isNew = meta?.isNew ?? product.isNew;
  const bestSeller = meta?.bestSeller ?? product.bestSeller;
  const availability = meta?.availability ?? "IN_STOCK";
  const isOpenBox = meta?.specialOffer?.isOpenBox ?? false;
  const isLastCall = meta?.specialOffer?.isLastCall ?? false;
  const isThursdaySale = meta?.specialOffer?.isThursdaySale ?? false;
  const price = meta?.price ?? product.price;
  const comparePrice = meta?.comparePrice !== undefined ? meta.comparePrice : product.comparePrice;
  const image = meta?.image || product.image;
  const imageAlt = meta?.imageAltText || product.name;

  return (
    <Link href={`/products/${product.id}`} className="group block">
      {/* Image container */}
      <div className="relative aspect-square overflow-hidden bg-night-card mb-5">
        <Image
          src={image}
          alt={imageAlt}
          fill
          className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        {(exclusive || isOpenBox || isLastCall || isThursdaySale) && (
          <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
            {isThursdaySale && (
              <div className="bg-gold-soft/90 backdrop-blur-sm px-3 py-1.5">
                <span className="text-[10px] tracking-[0.2em] uppercase font-semibold text-night">
                  Thursday Sale
                </span>
              </div>
            )}
            {isLastCall && (
              <div className="bg-rose-900/90 backdrop-blur-sm px-3 py-1.5">
                <span className="text-[10px] tracking-[0.2em] uppercase font-semibold text-rose-50">
                  Last Call
                </span>
              </div>
            )}
            {isOpenBox && (
              <div className="bg-night/85 backdrop-blur-sm border border-gold-soft/40 px-3 py-1.5">
                <span className="text-[10px] tracking-[0.2em] uppercase font-medium text-gold-soft">
                  Open Box
                </span>
              </div>
            )}
            {exclusive && (
              <div className="flex items-center gap-1.5 bg-night/85 backdrop-blur-sm border border-gold-soft/40 px-3 py-1.5">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-gold-soft" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                <span className="text-[10px] tracking-[0.2em] uppercase font-medium text-gold-soft">
                  {TIER_META[product.minTier as VipTier].label}
                </span>
              </div>
            )}
          </div>
        )}
        {(isNew || bestSeller) && (
          <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
            {bestSeller && (
              <div className="bg-gold-soft/90 backdrop-blur-sm px-3 py-1.5">
                <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-night">
                  Best Seller
                </span>
              </div>
            )}
            {isNew && (
              <div className="bg-night/80 backdrop-blur-sm border border-gold-soft/30 px-3 py-1.5">
                <span className="text-[11px] tracking-[0.24em] uppercase font-medium text-gold-soft">
                  New
                </span>
              </div>
            )}
          </div>
        )}
        {/* Availability, only surfaced when it's not the default in-stock state */}
        {availability !== "IN_STOCK" && (
          <div className="absolute bottom-3 left-3">
            <AvailabilityBadge status={availability} variant="dark" />
          </div>
        )}
        {/* quick-view bar */}
        <div className="absolute bottom-0 left-0 right-0 bg-night/80 backdrop-blur-sm py-3.5 text-center translate-y-full group-hover:translate-y-0 transition-transform duration-500">
          <span className="text-[11px] tracking-[0.24em] uppercase font-medium text-warm-white">
            View Details
          </span>
        </div>
      </div>

      {/* Product info */}
      <h3 className="font-serif text-[21px] font-light text-warm-white mb-2 leading-snug group-hover:text-gold-soft transition-colors duration-300">
        {product.name}
      </h3>
      <p className="text-[11px] tracking-[0.22em] uppercase font-normal text-warm-dim mb-2.5">
        {product.material}
      </p>
      <p className="flex items-baseline gap-2.5">
        <span className="text-[15px] font-normal text-gold-soft">{formatPrice(price)}</span>
        {comparePrice && comparePrice > price && (
          <span className="text-[12px] font-light text-warm-dim line-through">
            {formatPrice(comparePrice)}
          </span>
        )}
      </p>
    </Link>
  );
}
