import Image from "next/image";
import Link from "next/link";
import type { TileProduct } from "@/lib/product-tile";
import { formatPrice } from "@/lib/utils";
import ArrowIcon from "@/components/ui/ArrowIcon";

/** A full-bleed RGB collection card: the colour engine shown in motion when a clip exists. */
export default function RgbProductCard({
  product,
  video,
  image,
  priority = false,
}: {
  product: TileProduct;
  video?: string;
  image: string;
  priority?: boolean;
}) {
  const media = "object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105";
  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl bg-night-card text-warm-white ring-1 ring-warm-white/8 transition-colors duration-500 hover:ring-gold-bright/40"
    >
      <div className="relative aspect-square overflow-hidden bg-night">
        {video ? (
          <video
            src={video}
            poster={image}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden
            className={`absolute inset-0 size-full ${media}`}
          />
        ) : (
          <Image
            src={image}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className={media}
          />
        )}
        <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-night/70 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] backdrop-blur-md">
          <span
            aria-hidden
            className="size-2.5 animate-[spin_6s_linear_infinite] rounded-full bg-[conic-gradient(#f87171,#facc15,#4ade80,#60a5fa,#c084fc,#f87171)]"
          />
          RGBCW
        </span>
      </div>

      <div className="flex flex-1 items-end justify-between gap-4 p-5 lg:p-6">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-warm-white/55">{product.categoryLabel}</p>
          <h3 className="mt-2 font-serif text-[22px] font-light leading-tight transition-colors duration-300 group-hover:text-gold-bright lg:text-[24px]">
            {product.name}
          </h3>
          <p className="mt-3 flex items-baseline gap-2 text-[15px]">
            <span>{formatPrice(product.price)}</span>
            {product.comparePrice && product.comparePrice > product.price && (
              <s className="text-[13px] text-warm-white/45">{formatPrice(product.comparePrice)}</s>
            )}
          </p>
        </div>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-warm-white/15 transition-all duration-500 group-hover:-rotate-45 group-hover:border-gold-bright group-hover:bg-gold-bright group-hover:text-ink">
          <ArrowIcon />
        </span>
      </div>
    </Link>
  );
}
