import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { formatPrice } from "@/lib/utils";
import type { NavCategory } from "@/lib/taxonomy";

export type LandscapeKit = { id: string; name: string; image: string; price: number };

export default function LandscapeBuilder({
  category,
  kit,
}: {
  category: NavCategory | undefined;
  kit: LandscapeKit | null;
}) {
  if (!category) return null;
  const tiles = category.children.slice(0, 8);

  return (
    <section aria-labelledby="landscape-heading" className="bg-night px-5 py-20 sm:px-8 lg:px-14 lg:py-32">
      <div className="mx-auto max-w-360">
        <Reveal>
          <div className="mb-14 grid items-end gap-8 lg:grid-cols-2 lg:gap-10">
            <div>
              <p className="mb-5 text-[12px] font-semibold uppercase tracking-[0.42em] text-gold-bright">Landscape Projects</p>
              <h2
                id="landscape-heading"
                className="font-serif text-[clamp(2.25rem,4.6vw,4.25rem)] font-normal leading-[1.04] tracking-[-0.015em] text-warm-white text-balance"
              >
                One system, from stake to switch.
              </h2>
            </div>
            <p className="max-w-130 text-[17px] font-light leading-[1.8] text-warm-muted">
              Start with a complete kit, or build your own low-voltage system fixture by fixture. Every piece is designed to
              run on the same transformer and cable.
            </p>
          </div>
        </Reveal>

        {tiles.length > 0 && (
          <ul className="grid grid-cols-1 gap-px border border-warm-white/10 bg-warm-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {tiles.map((t, i) => (
              <li key={t.id} className="bg-night">
                <Link href={t.href} className="group flex h-full min-h-44 flex-col gap-3 px-7 pb-7 pt-8 transition-colors duration-300 hover:bg-night-card">
                  <span className="text-[12px] font-semibold tracking-[0.2em] text-gold-bright">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-serif text-[26px] leading-tight text-warm-white">{t.name}</span>
                  <span aria-hidden className="mt-auto text-gold-bright transition-transform duration-300 group-hover:translate-x-1.5">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {kit && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-6 bg-night-card px-7 py-7">
            <div className="flex items-center gap-5">
              <span className="relative h-16 w-22 shrink-0 overflow-hidden bg-white">
                <Image src={kit.image} alt="" fill sizes="88px" className="object-contain" />
              </span>
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-gold-bright">Or start complete</p>
                <p className="mt-1.5 text-[17px] font-medium text-warm-white">
                  {kit.name} · {formatPrice(kit.price)}
                </p>
              </div>
            </div>
            <Link
              href={`/products/${kit.id}`}
              className="group inline-flex h-13 items-center gap-3 bg-gold-bright px-6.5 text-[13px] font-bold uppercase tracking-[0.16em] text-ink transition-colors duration-300 hover:bg-[#d9bc87]"
            >
              Shop the Kit
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
