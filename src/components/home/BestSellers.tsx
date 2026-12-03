import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { formatPrice } from "@/lib/utils";
import type { HomeProduct } from "@/lib/home-products";

export default function BestSellers({ products }: { products: HomeProduct[] }) {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="best-heading" className="bg-ivory px-5 py-20 text-ink sm:px-8 lg:px-14 lg:py-32">
      <div className="mx-auto max-w-360">
        <Reveal>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="mb-5 text-[12px] font-semibold uppercase tracking-[0.42em] text-gold-ink">Most Loved</p>
              <h2
                id="best-heading"
                className="font-serif text-[clamp(2.25rem,4.6vw,4.25rem)] font-normal leading-[1.04] tracking-[-0.015em]"
              >
                Best sellers
              </h2>
            </div>
            <Link
              href="/collections?collection=best-sellers"
              className="border-b border-ink pb-1.5 text-[13px] font-bold uppercase tracking-[0.16em] transition-colors hover:border-gold-ink hover:text-gold-ink"
            >
              View all
            </Link>
          </div>
        </Reveal>

        <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-14">
          {products.map((p, i) => {
            const saving = p.comparePrice ? p.comparePrice - p.price : 0;
            return (
              <li key={p.id}>
                <Reveal delay={(i % 4) * 90}>
                  <Link href={`/products/${p.id}`} className="group block">
                    <div className="relative mb-4 aspect-4/5 overflow-hidden bg-white">
                      <Image
                        src={p.image}
                        alt={p.imageAlt}
                        fill
                        sizes="(max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.045]"
                      />
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 lg:left-4 lg:top-4">
                        {saving > 0 && (
                          <span className="bg-ink px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-ivory">
                            Save {formatPrice(saving)}
                          </span>
                        )}
                        {p.isNew && (
                          <span className="bg-ivory/95 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-ink">
                            New
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-ink">
                      {p.categoryLabel}
                    </p>
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                      <h3 className="text-[15px] font-semibold leading-snug transition-colors group-hover:text-gold-ink lg:text-[16px]">
                        {p.name}
                      </h3>
                      <p className="whitespace-nowrap text-[15px] font-semibold lg:text-[16px]">
                        {formatPrice(p.price)}
                        {p.comparePrice && (
                          <s className="ml-2 font-normal text-ink-muted">{formatPrice(p.comparePrice)}</s>
                        )}
                      </p>
                    </div>
                    <p className="mt-1 text-[14px] text-ink-muted">{p.material}</p>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
