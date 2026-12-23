"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { HomeProduct } from "@/lib/home-products";
import { gsap, Flip, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import ArrowIcon from "@/components/ui/ArrowIcon";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";
import ProductTile from "@/components/product/ProductTile";

const PER_TAB = 6;

const TABS = [
  { id: "best", label: "Best sellers", match: (p: HomeProduct) => p.isFeatured || p.isBestSeller },
  { id: "new", label: "New arrivals", match: (p: HomeProduct) => p.isNew },
  { id: "sale", label: "On sale", match: (p: HomeProduct) => p.comparePrice !== null },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function ProductShowcase({ products }: { products: HomeProduct[] }) {
  const ref = useRef<HTMLElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const tabs = TABS.filter((t) => products.some(t.match));
  const [active, setActive] = useState<TabId | undefined>(tabs[0]?.id);

  const tab = tabs.find((t) => t.id === active) ?? tabs[0];
  const visible = tab ? products.filter(tab.match).slice(0, PER_TAB) : [];

  useGSAP(
    () => {
      const state = flipState.current;
      if (!state) return;
      flipState.current = null;
      Flip.from(state, {
        targets: "[data-flip-id]",
        duration: 0.75,
        ease: "power3.inOut",
        stagger: 0.03,
        absolute: true,
        onEnter: (els) =>
          gsap.fromTo(els, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.6, delay: 0.15 }),
      });
    },
    { scope: ref, dependencies: [active] }
  );

  function select(id: TabId) {
    if (id === active) return;
    if (!prefersReducedMotion()) {
      flipState.current = Flip.getState(ref.current?.querySelectorAll("[data-flip-id]") ?? []);
    }
    setActive(id);
  }

  if (!tab) return null;

  return (
    <section ref={ref} id="shop" aria-labelledby="showcase-title" className="bg-ivory text-ink">
      <div className="mx-auto max-w-400 px-3 py-24 sm:px-4 lg:py-32">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-8 px-2 lg:mb-14 lg:px-6">
          <div>
            <Eyebrow tone="light">Shop the edit</Eyebrow>
            <h2
              id="showcase-title"
              className="mt-6 font-serif text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.02] tracking-[-0.02em]"
            >
              Most-loved, <em className="text-gold-ink">right now.</em>
            </h2>
          </div>
          {tabs.length > 1 && (
            <div role="tablist" aria-label="Filter products" className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-ivory-soft p-1 ring-1 ring-line-light [scrollbar-width:none]">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={t.id === tab.id}
                  aria-controls="showcase-grid"
                  onClick={() => select(t.id)}
                  className={`whitespace-nowrap rounded-full px-3.5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors duration-300 sm:px-5 sm:text-[11px] sm:tracking-[0.16em] ${
                    t.id === tab.id ? "bg-ink text-warm-white" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div id="showcase-grid" role="tabpanel" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <article className="group relative isolate col-span-2 flex min-h-90 flex-col justify-end overflow-hidden rounded-3xl bg-night p-7 text-warm-white lg:col-span-1 lg:row-span-2 lg:p-8">
            <Image
              src="/pexels-pixabay-221288.jpg"
              alt=""
              fill
              sizes="(min-width: 1024px) 25vw, 100vw"
              className="-z-10 object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.05]"
            />
            <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/50 to-transparent" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-bright">After-dark essentials</p>
            <h3 className="mt-3 font-serif text-[28px] font-light leading-[1.1]">
              <Link href="/collections?category=landscape" className="after:absolute after:inset-0">
                Make the garden part of the house.
              </Link>
            </h3>
            <span className="mt-6 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-warm-white/80 transition-colors group-hover:text-gold-bright">
              Shop landscape
              <ArrowIcon className="transition-transform duration-300 group-hover:translate-x-1" />
            </span>
          </article>

          {visible.map((p) => (
            <div key={p.id} data-flip-id={p.id}>
              <ProductTile product={p} />
            </div>
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <PillLink href="/collections" variant="dark">
            Shop all products
          </PillLink>
        </div>
      </div>
    </section>
  );
}
