import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { resolveCategoryImage } from "@/lib/category-images";
import type { NavCategory } from "@/lib/taxonomy";

type Space = { id: string; name: string; href: string };

const TILE_LAYOUT = [
  "sm:col-span-2 lg:col-span-7 lg:row-span-2",
  "lg:col-span-5",
  "lg:col-span-5",
  "lg:col-span-4",
  "sm:col-span-2 lg:col-span-8",
];
const TILE_FALLBACK = "lg:col-span-4";

export default function CategoryGrid({
  categories,
  spaces,
}: {
  categories: NavCategory[];
  spaces: Space[];
}) {
  return (
    <section aria-labelledby="collections-heading" className="bg-ivory px-5 py-20 text-ink sm:px-8 lg:px-14 lg:py-32">
      <div className="mx-auto max-w-360">
        <Reveal>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-8 lg:mb-14">
            <div>
              <p className="mb-5 text-[12px] font-semibold uppercase tracking-[0.42em] text-gold-ink">The Collections</p>
              <h2
                id="collections-heading"
                className="max-w-190 font-serif text-[clamp(2.25rem,4.6vw,4.25rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance"
              >
                Every façade, every room, every hour after dusk.
              </h2>
            </div>
            {spaces.length > 0 && (
              <div className="flex max-w-115 flex-col gap-3.5">
                <span className="text-[12px] font-semibold uppercase tracking-[0.24em] text-ink-muted">Shop by space</span>
                <ul className="flex flex-wrap gap-2">
                  {spaces.slice(0, 8).map((s) => (
                    <li key={s.id}>
                      <Link
                        href={s.href}
                        className="inline-flex min-h-10 items-center rounded-full border border-[#d6cbb6] px-4.5 text-[14px] transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-ivory"
                      >
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Reveal>

        <div className="grid auto-rows-[260px] grid-cols-1 gap-4 sm:grid-cols-2 lg:auto-rows-[300px] lg:grid-cols-12 lg:gap-5">
          {categories.map((c, i) => {
            const large = i === 0 || i === 4;
            return (
              <Link
                key={c.id}
                href={c.href}
                className={`group relative block overflow-hidden bg-ink text-warm-white ${TILE_LAYOUT[i] ?? TILE_FALLBACK}`}
              >
                <Image
                  src={resolveCategoryImage(c.slug, c.image)}
                  alt=""
                  fill
                  sizes={large ? "(max-width: 1024px) 100vw, 60vw" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 40vw"}
                  className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.045]"
                />
                <div aria-hidden className="absolute inset-0 bg-linear-to-t from-[rgba(20,17,13,0.8)] via-[rgba(20,17,13,0.1)] to-transparent" />
                <div className="absolute inset-x-7 bottom-6 flex items-end justify-between gap-4 lg:inset-x-8 lg:bottom-7">
                  <div>
                    <h3 className={`font-serif leading-tight ${large ? "text-[clamp(1.75rem,2.6vw,2.5rem)]" : "text-[26px] lg:text-[28px]"}`}>
                      {c.name}
                    </h3>
                    {large && c.children.length > 0 && (
                      <p className="mt-2 text-[15px] text-[#e5d8c3]">
                        {c.children
                          .slice(0, 4)
                          .map((child) => child.name)
                          .join(", ")}
                      </p>
                    )}
                  </div>
                  <span aria-hidden className="text-[22px] transition-transform duration-500 group-hover:translate-x-1.5">→</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
