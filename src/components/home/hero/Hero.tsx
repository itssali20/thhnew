import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import type { HomeProduct } from "@/lib/home-products";
import ArrowIcon from "@/components/ui/ArrowIcon";
import PillLink from "@/components/ui/PillLink";
import QuickAddButton from "@/components/product/QuickAddButton";
import HeroStage from "./HeroStage";
import HeroScene from "./HeroScene";

const HEADLINE = [
  { text: "Light your home" },
  { text: "like an architect.", accent: true },
];

function FeaturedCard({ product }: { product: HomeProduct }) {
  const label = product.isFeatured ? "Featured piece" : product.isBestSeller ? "Best seller" : "New arrival";
  return (
    <article
      data-hero-card
      data-motion
      className="group invisible relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-ivory p-2.5 text-ink"
    >
      <div className="relative min-h-56 flex-1 overflow-hidden rounded-[18px] bg-white">
        <Image
          src={product.image}
          alt={product.imageAlt}
          fill
          sizes="(min-width: 1024px) 30vw, 100vw"
          className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.04]"
        />
        <span className="absolute left-3 top-3 rounded-full bg-ink px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-warm-white">
          {label}
        </span>
      </div>
      <div className="flex items-end justify-between gap-4 px-2.5 pb-1.5 pt-4">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-dim">{product.categoryLabel}</p>
          <h2 className="mt-1.5 truncate font-serif text-[20px] leading-tight">
            <Link href={`/products/${product.id}`} className="after:absolute after:inset-0">
              {product.name}
            </Link>
          </h2>
          <p className="mt-1.5 flex items-baseline gap-2 text-[15px]">
            {formatPrice(product.price)}
            {product.comparePrice && <s className="text-[13px] text-ink-dim">{formatPrice(product.comparePrice)}</s>}
          </p>
        </div>
        {product.quickAdd ? (
          <QuickAddButton slug={product.id} name={product.name} finish={product.quickAdd.finish} className="shrink-0" />
        ) : (
          <span className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-warm-white transition-transform duration-500 group-hover:-rotate-45">
            <ArrowIcon />
          </span>
        )}
      </div>
    </article>
  );
}

function MiniCard({
  href,
  eyebrow,
  title,
  className,
}: {
  href: string;
  eyebrow: string;
  title: string;
  className: string;
}) {
  return (
    <Link
      href={href}
      data-hero-card
      data-motion
      className={`group invisible flex flex-col justify-between rounded-3xl p-5 transition-transform duration-500 hover:-translate-y-1 ${className}`}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.24em] opacity-70">{eyebrow}</span>
        <ArrowIcon className="shrink-0 -rotate-45 transition-transform duration-500 group-hover:rotate-0" />
      </span>
      <span className="mt-8 font-serif text-[19px] leading-[1.2] lg:text-[21px]">{title}</span>
    </Link>
  );
}

export default function Hero({ featured }: { featured: HomeProduct | null }) {
  return (
    <HeroStage className="bg-night px-3 pb-3 pt-28 text-warm-white sm:px-4 lg:h-svh lg:max-h-250 lg:min-h-180 lg:pt-31">
      <div className="mx-auto grid h-full max-w-400 grid-cols-1 gap-3 lg:grid-cols-12">
        <div
          data-hero-card
          data-motion
          className="invisible relative isolate h-[min(82svh,760px)] min-h-140 overflow-hidden rounded-3xl bg-[#0b0c10] lg:col-span-8 lg:h-full lg:min-h-0"
        >
          <HeroScene>
            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end p-6 sm:p-9 lg:p-12">
              <div className="pointer-events-auto max-w-2xl">
                <p
                  data-hero-in
                  data-motion
                  className="invisible inline-flex items-center gap-2.5 rounded-full border border-warm-white/20 bg-night/30 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-warm-white/85 backdrop-blur-md"
                >
                  <span aria-hidden className="size-1.5 rounded-full bg-gold-bright shadow-[0_0_10px_2px_rgba(203,170,114,0.8)]" />
                  Outdoor Living. Refined.
                </p>
                <h1
                  id="hero-title"
                  data-hero-title
                  data-motion
                  className="invisible mt-6 font-serif text-[clamp(2.5rem,4.9vw,5.25rem)] font-normal leading-[0.98] tracking-[-0.025em]"
                >
                  {HEADLINE.map((line) => (
                    <span key={line.text} className="block overflow-hidden pb-[0.07em]">
                      <span data-hero-line className={`block ${line.accent ? "italic text-[#ead7b1]" : ""}`}>
                        {line.text}
                      </span>
                    </span>
                  ))}
                </h1>
                <p
                  data-hero-in
                  data-motion
                  className="invisible mt-5 max-w-md text-[15px] font-light leading-[1.7] text-warm-white/80 lg:text-[16px]"
                >
                  Designer outdoor, landscape and indoor lighting, ceiling fans and kitchen &amp; bath, chosen to make
                  every evening at home feel designed.
                </p>
                <div data-hero-in data-motion className="invisible mt-8 flex flex-wrap gap-3">
                  <PillLink href="/collections">Shop All Lighting</PillLink>
                  <PillLink href="/design" variant="outline-light">
                    Plan My Lighting
                  </PillLink>
                </div>
              </div>
            </div>
          </HeroScene>
        </div>

        <div className="flex min-h-0 flex-col gap-3 lg:col-span-4">
          {featured ? (
            <FeaturedCard product={featured} />
          ) : (
            <MiniCard
              href="/collections"
              eyebrow="The collection"
              title="Explore every fixture, fan and finish."
              className="min-h-56 flex-1 bg-ivory text-ink"
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <MiniCard
              href="/special-offers"
              eyebrow="Special offers"
              title="Open-box & last-call pieces"
              className="min-h-40 bg-gold-bright text-ink"
            />
            <MiniCard
              href="/trade"
              eyebrow="THH Trade"
              title="Pricing for designers & builders"
              className="min-h-40 border border-warm-white/10 bg-night-card text-warm-white"
            />
          </div>
        </div>
      </div>
    </HeroStage>
  );
}
