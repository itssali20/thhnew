import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import type { HomeProduct } from "@/lib/home-products";
import type { NavCategory } from "@/lib/taxonomy";

const HERO_IMAGE = "/enhanced-house.png";

export default function HomeHero({
  featured,
  categories,
}: {
  featured: HomeProduct | null;
  categories: NavCategory[];
}) {
  const index = categories.slice(0, 4);

  return (
    <section className="relative flex min-h-[760px] h-svh max-h-[1080px] flex-col overflow-hidden bg-[#0f0d0a]">
      <Image
        src={HERO_IMAGE}
        alt="A modern cantilevered home at dusk, its terrace, pool and façade washed in warm architectural light"
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_40%] animate-hero-zoom"
      />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,13,10,0.78)_0%,rgba(15,13,10,0.15)_26%,rgba(15,13,10,0.1)_46%,rgba(15,13,10,0.82)_82%,var(--color-night)_100%)]" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,13,10,0.72)_0%,rgba(15,13,10,0)_58%)]" />

      <div className="relative z-10 mx-auto flex w-full max-w-360 flex-1 flex-col justify-end px-5 pb-10 pt-32 sm:px-8 lg:px-14 lg:pb-12">
        <div className="flex flex-wrap items-end justify-between gap-10">
          <div className="max-w-190">
            <p className="mb-6 text-[12px] font-semibold uppercase tracking-[0.42em] text-gold-bright animate-rise">Outdoor Living. Refined.</p>
            <h1 className="font-serif text-[clamp(2.9rem,7.2vw,6.75rem)] font-normal leading-[0.98] tracking-[-0.02em] text-warm-white text-balance animate-rise [animation-delay:150ms]">
              Light that shapes <em className="italic text-[#e7d3ae]">the evening.</em>
            </h1>
            <p className="mt-7 max-w-135 text-[16px] font-light leading-[1.75] text-[#ddd0bb] lg:text-[19px] animate-rise [animation-delay:300ms]">
              Architectural outdoor lighting, landscape systems, ceiling fans and kitchen &amp; bath, curated for homes
              designed to be lived in after dark.
            </p>
            <div className="mt-10 flex flex-wrap gap-3.5 animate-rise [animation-delay:450ms]">
              <Link
                href="/collections"
                className="group inline-flex h-14 items-center gap-3 bg-gold-bright px-8 text-[13px] font-bold uppercase tracking-[0.16em] text-ink transition-colors duration-300 hover:bg-[#d9bc87]"
              >
                Explore the Collection
                <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
              </Link>
              <Link
                href="/design"
                className="inline-flex h-14 items-center gap-3 border border-warm-white/40 px-7 text-[13px] font-semibold uppercase tracking-[0.16em] text-warm-white backdrop-blur-sm transition-colors duration-300 hover:border-warm-white/70 hover:bg-warm-white/10"
              >
                Visualize Your Space
              </Link>
            </div>
          </div>

          {featured && (
            <Link
              href={`/products/${featured.id}`}
              className="group hidden w-90 items-center gap-4 border border-warm-white/15 bg-[rgba(21,18,14,0.62)] p-3.5 backdrop-blur-xl transition-colors duration-300 hover:border-gold-soft/50 lg:flex animate-rise [animation-delay:700ms]"
            >
              <span className="relative size-24 shrink-0 overflow-hidden bg-white">
                <Image src={featured.image} alt={featured.imageAlt} fill sizes="96px" className="object-cover" />
              </span>
              <span className="flex min-w-0 flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-bright">Featured</span>
                <span className="font-serif text-[19px] leading-tight text-warm-white">{featured.name}</span>
                <span className="flex items-center gap-2.5 text-[14px] text-warm-muted">
                  {formatPrice(featured.price)}
                  {featured.comparePrice && <s className="opacity-70">{formatPrice(featured.comparePrice)}</s>}
                  <span aria-hidden className="ml-auto text-gold-bright transition-transform duration-300 group-hover:translate-x-1">→</span>
                </span>
              </span>
            </Link>
          )}
        </div>

        {index.length > 0 && (
          <nav
            aria-label="Collections"
            className="mt-14 grid grid-cols-2 border-t border-warm-white/20 lg:mt-16 lg:grid-cols-4 animate-fade-in [animation-delay:900ms]"
          >
            {index.map((c, i) => (
              <Link key={c.id} href={c.href} className="group flex flex-col gap-1.5 py-5 pr-6">
                <span className="text-[11px] tracking-[0.2em] text-gold-bright">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex justify-between text-[15px] font-medium text-warm-white transition-colors group-hover:text-gold-bright">
                  {c.name}
                  <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1.5">→</span>
                </span>
              </Link>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}
