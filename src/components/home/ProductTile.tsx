import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import type { HomeProduct } from "@/lib/home-products";
import ArrowIcon from "@/components/ui/ArrowIcon";
import QuickAddButton from "@/components/product/QuickAddButton";

export default function ProductTile({ product }: { product: HomeProduct }) {
  const saving = product.comparePrice ? product.comparePrice - product.price : 0;
  const href = `/products/${product.id}`;

  return (
    <article className="group relative flex h-full flex-col rounded-3xl bg-white p-2 ring-1 ring-ink/6 transition-shadow duration-500 hover:shadow-[0_30px_60px_-34px_rgba(28,24,19,0.45)]">
      <div className="relative aspect-square overflow-hidden rounded-[18px] bg-ivory-soft">
        <Image
          src={product.image}
          alt={product.imageAlt}
          fill
          sizes="(min-width: 1024px) 22vw, 50vw"
          className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.05]"
        />
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {saving > 0 && (
            <span className="rounded-full bg-gold-bright px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink">
              Save {formatPrice(saving)}
            </span>
          )}
          {product.isNew && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-warm-white">
              New
            </span>
          )}
        </div>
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
