import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import type { HomeProduct } from "@/lib/home-products";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";
import StaggerReveal from "@/components/ui/StaggerReveal";
import TextReveal from "@/components/ui/TextReveal";

function ProductTile({ product }: { product: HomeProduct }) {
  const saving = product.comparePrice ? product.comparePrice - product.price : 0;
  return (
    <article data-stagger className="group relative">
      <div className="relative aspect-square overflow-hidden rounded-sm bg-white">
        <Image
          src={product.image}
          alt={product.imageAlt}
          fill
          sizes="(min-width: 1024px) 25vw, 50vw"
          className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.05]"
        />
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.isNew && (
            <span className="rounded-full bg-ink px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-warm-white">
              New
            </span>
          )}
          {saving > 0 && (
            <span className="rounded-full bg-gold-bright px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink">
              Save {formatPrice(saving)}
            </span>
          )}
        </div>
        <span
          aria-hidden
          className="absolute inset-x-3 bottom-3 flex translate-y-3 items-center justify-center rounded-full bg-ink/90 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-warm-white opacity-0 backdrop-blur transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100"
        >
          View piece
        </span>
      </div>
      <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-dim">{product.categoryLabel}</p>
      <h3 className="mt-2 line-clamp-2 font-serif text-[18px] leading-snug text-ink transition-colors duration-300 group-hover:text-gold-ink lg:text-[20px]">
        <Link href={`/products/${product.id}`} className="after:absolute after:inset-0">
          {product.name}
        </Link>
      </h3>
      <p className="mt-2.5 flex items-baseline gap-2.5 text-[15px] text-ink">
        {formatPrice(product.price)}
        {product.comparePrice && <s className="text-[13px] text-ink-dim">{formatPrice(product.comparePrice)}</s>}
      </p>
    </article>
  );
}

export default function ProductEdit({ products }: { products: HomeProduct[] }) {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="edit-title" className="bg-ivory text-ink">
      <div className="mx-auto max-w-360 px-5 py-28 sm:px-8 lg:px-14 lg:py-40">
        <div className="flex flex-wrap items-end justify-between gap-10">
          <div className="max-w-2xl">
            <Eyebrow tone="light">The Edit</Eyebrow>
            <TextReveal id="edit-title" className="mt-6 font-serif text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.02] tracking-[-0.02em]">
              The pieces we&rsquo;re known for.
            </TextReveal>
          </div>
          <div className="max-w-sm">
            <p className="text-[15px] font-light leading-[1.8] text-ink-muted">
              Featured designs and best sellers, chosen by our clients and our lighting specialists alike.
            </p>
            <PillLink href="/collections" variant="outline-dark" className="mt-7">
              Shop all
            </PillLink>
          </div>
        </div>

        <StaggerReveal className="mt-16 grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:mt-20 lg:grid-cols-4 lg:gap-x-8">
          {products.map((p) => (
            <ProductTile key={p.id} product={p} />
          ))}
        </StaggerReveal>
      </div>
    </section>
  );
}
