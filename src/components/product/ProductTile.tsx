import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import type { TileBadge, TileProduct } from "@/lib/product-tile";
import ArrowIcon from "@/components/ui/ArrowIcon";
import AvailabilityBadge from "./AvailabilityBadge";
import QuickAddButton from "./QuickAddButton";

const BADGE_TONE: Record<TileBadge["tone"], string> = {
  gold: "bg-gold-bright text-ink",
  ink: "bg-ink text-warm-white",
  rose: "bg-rose-900 text-rose-50",
  outline: "bg-white/85 text-ink ring-1 ring-ink/15 backdrop-blur-sm",
};

function Badge({ badge }: { badge: TileBadge }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${BADGE_TONE[badge.tone]}`}
    >
      {badge.label}
    </span>
  );
}

/** The storefront's product card: white, rounded, with offer badges and a one-tap add when no options are needed. */
export default function ProductTile({
  product,
  sizes = "(min-width: 1024px) 22vw, 50vw",
  priority = false,
  showBestSeller = false,
  note,
  action,
}: {
  product: TileProduct;
  sizes?: string;
  priority?: boolean;
  showBestSeller?: boolean;
  /** A short line under the price, e.g. an open-box condition. */
  note?: string;
  /** A control pinned to the image's top-right corner, e.g. remove from wishlist. */
  action?: ReactNode;
}) {
  const saving = product.comparePrice ? product.comparePrice - product.price : 0;
  const href = `/products/${product.id}`;
  const badges: TileBadge[] = [
    ...(saving > 0 ? [{ label: `Save ${formatPrice(saving)}`, tone: "gold" as const }] : []),
    ...(product.isNew ? [{ label: "New", tone: "ink" as const }] : []),
    ...(showBestSeller && product.isBestSeller && !product.isNew ? [{ label: "Best seller", tone: "outline" as const }] : []),
    ...product.badges,
  ];

  return (
    <article className="group relative flex h-full flex-col rounded-3xl bg-white p-2 ring-1 ring-ink/6 transition-shadow duration-500 hover:shadow-[0_30px_60px_-34px_rgba(28,24,19,0.45)]">
      <div className="relative aspect-square overflow-hidden rounded-[18px] bg-ivory-soft">
        <Image
          src={product.image}
          alt={product.imageAlt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.05]"
        />
        {badges.length > 0 && (
          <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
            {badges.slice(0, 3).map((b) => (
              <Badge key={b.label} badge={b} />
            ))}
          </div>
        )}
        {action && <div className="absolute right-2.5 top-2.5 z-10">{action}</div>}
        {product.availability !== "IN_STOCK" && (
          <div className="absolute bottom-2.5 left-2.5">
            <AvailabilityBadge status={product.availability} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-2.5 pb-2 pt-4 sm:px-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-dim">{product.categoryLabel}</p>
        <h3 className="mt-1.5 line-clamp-2 font-serif text-[16px] leading-snug text-ink sm:text-[18px]">
          <Link href={href} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h3>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-[15px] text-ink">
          {formatPrice(product.price)}
          {product.comparePrice && <s className="text-[13px] text-ink-dim">{formatPrice(product.comparePrice)}</s>}
        </p>
        {note && <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-ink">{note}</p>}
        <div className="mt-auto pt-4">
          {product.quickAdd ? (
            <QuickAddButton slug={product.id} name={product.name} finish={product.quickAdd.finish} className="w-full" />
          ) : (
            <span className="relative inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-ink/15 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors duration-300 group-hover:border-ink group-hover:bg-ink group-hover:text-warm-white sm:text-[11px] sm:tracking-[0.18em]">
              <span className="sm:hidden">Options</span>
              <span className="hidden sm:inline">Choose options</span>
              <ArrowIcon size={12} />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
