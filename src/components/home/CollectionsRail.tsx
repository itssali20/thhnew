"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, useGSAP } from "@/lib/gsap";
import ArrowIcon from "@/components/ui/ArrowIcon";
import Eyebrow from "@/components/ui/Eyebrow";

export type RailCollection = {
  id: string;
  name: string;
  href: string;
  image: string;
  subs: { name: string; href: string }[];
};

/**
 * Category cards that scroll sideways while the section is pinned on large
 * screens; on touch and small screens it is a native scroll-snap carousel.
 */
export default function CollectionsRail({ collections }: { collections: RailCollection[] }) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const track = ref.current?.querySelector<HTMLElement>("[data-rail-track]");
        const progress = ref.current?.querySelector<HTMLElement>("[data-rail-progress]");
        if (!track || !progress) return;
        const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);

        gsap
          .timeline({
            scrollTrigger: {
              trigger: ref.current,
              start: "top top",
              end: () => `+=${distance()}`,
              pin: true,
              scrub: 0.8,
              invalidateOnRefresh: true,
            },
          })
          .to(track, { x: () => -distance(), ease: "none" }, 0)
          .fromTo(progress, { scaleX: 0 }, { scaleX: 1, ease: "none" }, 0);
      });
      return () => mm.revert();
    },
    { scope: ref }
  );

  if (collections.length === 0) return null;

  return (
    <section ref={ref} aria-labelledby="collections-title" className="overflow-hidden bg-night text-warm-white">
      <div className="flex flex-col justify-center py-24 lg:h-svh lg:py-0">
        <div className="mx-auto flex w-full max-w-360 flex-wrap items-end justify-between gap-8 px-5 sm:px-8 lg:px-14">
          <div>
            <Eyebrow>The Collections</Eyebrow>
            <h2
              id="collections-title"
              className="mt-6 font-serif text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.02] tracking-[-0.02em]"
            >
              Every light, <em className="text-[#ead7b1]">considered.</em>
            </h2>
          </div>
          <div className="flex items-center gap-8">
            <span aria-hidden className="hidden h-px w-40 overflow-hidden bg-warm-white/15 lg:block">
              <span data-rail-progress className="block h-full origin-left scale-x-0 bg-gold-bright" />
            </span>
            <Link
              href="/collections"
              className="group inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-warm-white/85 transition-colors hover:text-gold-bright"
            >
              View all
              <ArrowIcon className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        <div className="mt-12 snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] lg:mt-14 lg:overflow-visible [&::-webkit-scrollbar]:hidden">
          <ul data-rail-track className="flex w-max gap-4 px-5 sm:px-8 lg:gap-6 lg:px-14">
            {collections.map((c, i) => (
              <li key={c.id} className="snap-start scroll-ml-5 sm:scroll-ml-8">
                <article className="group relative aspect-4/5 w-[78vw] overflow-hidden rounded-sm bg-night-card sm:w-[44vw] lg:h-[min(62svh,600px)] lg:w-auto">
                  <Image
                    src={c.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 32vw, (min-width: 640px) 44vw, 78vw"
                    className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.06]"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,13,10,0.35)_0%,rgba(15,13,10,0)_30%,rgba(15,13,10,0.15)_55%,rgba(15,13,10,0.88)_100%)]"
                  />
                  <span className="absolute left-6 top-6 font-serif text-[15px] italic text-warm-white/80">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-6 lg:p-8">
                    <h3 className="font-serif text-[clamp(1.6rem,2.4vw,2.3rem)] font-light leading-tight">
                      <Link href={c.href} className="after:absolute after:inset-0">
                        {c.name}
                      </Link>
                    </h3>
                    {c.subs.length > 0 && (
                      <ul className="relative mt-4 flex flex-wrap gap-2">
                        {c.subs.slice(0, 3).map((s) => (
                          <li key={s.href}>
                            <Link
                              href={s.href}
                              className="inline-block rounded-full border border-warm-white/20 bg-night/30 px-3.5 py-1.5 text-[11px] tracking-[0.06em] text-warm-white/85 backdrop-blur-sm transition-colors hover:border-gold-bright hover:text-gold-bright"
                            >
                              {s.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    <span className="mt-6 flex items-center justify-between border-t border-warm-white/20 pt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-warm-white/70 transition-colors group-hover:text-gold-bright">
                      Explore
                      <ArrowIcon className="transition-transform duration-500 group-hover:translate-x-1.5" />
                    </span>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
