"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import ArrowIcon from "@/components/ui/ArrowIcon";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";

export type FinderCategory = { slug: string; name: string; image: string; href: string; usesSpaces: boolean };
export type FinderSpace = { slug: string; name: string };

/**
 * Two-step guided entry into the catalogue: pick a category, then (where it
 * applies) a space, and land on /collections with both filters set.
 */
export default function LightFinder({ categories, spaces }: { categories: FinderCategory[]; spaces: FinderSpace[] }) {
  const ref = useRef<HTMLElement>(null);
  const mounted = useRef(false);
  const [categorySlug, setCategorySlug] = useState<string | null>(null);
  const [spaceSlug, setSpaceSlug] = useState<string | null>(null);

  const category = categories.find((c) => c.slug === categorySlug) ?? null;
  const space = spaces.find((s) => s.slug === spaceSlug) ?? null;
  const step = category?.usesSpaces && spaces.length > 0 ? 2 : 1;

  useGSAP(
    () => {
      if (!mounted.current) {
        mounted.current = true;
        return;
      }
      if (prefersReducedMotion()) return;
      gsap.from("[data-step-item]", { y: 18, autoAlpha: 0, duration: 0.6, stagger: 0.035, ease: "power3.out" });
    },
    { scope: ref, dependencies: [step] }
  );

  if (categories.length === 0) return null;

  const href = category
    ? category.usesSpaces && space
      ? `/collections?category=${category.slug}&space=${space.slug}`
      : category.href
    : "/collections";
  const resultLabel = category ? `Show ${category.name}${space ? ` for ${space.name}` : ""}` : "Browse everything";

  return (
    <section ref={ref} aria-labelledby="finder-title" className="bg-ivory px-3 pb-24 sm:px-4 lg:pb-32">
      <div className="mx-auto grid max-w-400 overflow-hidden rounded-[32px] bg-night text-warm-white lg:grid-cols-[5fr_7fr]">
        <div className="flex flex-col p-8 sm:p-10 lg:p-14">
          <Eyebrow>Light finder</Eyebrow>
          <h2
            id="finder-title"
            className="mt-6 font-serif text-[clamp(2.2rem,4.2vw,3.9rem)] font-light leading-[1.04] tracking-[-0.02em]"
          >
            Find your light in <em className="text-[#ead7b1]">two taps.</em>
          </h2>
          <p className="mt-6 max-w-sm text-[15px] font-light leading-[1.8] text-warm-muted">
            Tell us where you are lighting and we will take you straight to the fixtures that fit.
          </p>

          <ol className="mt-10 space-y-3 border-t border-warm-white/10 pt-8 text-[13px]" aria-label="Your selection">
            <li className="flex items-center justify-between gap-4">
              <span className="text-warm-white/50">01 Where</span>
              <span className={category ? "text-warm-white" : "text-warm-white/30"}>{category?.name ?? "Choose below"}</span>
            </li>
            {(!category || category.usesSpaces) && spaces.length > 0 && (
              <li className="flex items-center justify-between gap-4">
                <span className="text-warm-white/50">02 Space</span>
                <span className={space ? "text-warm-white" : "text-warm-white/30"}>
                  {space?.name ?? (category ? "Anywhere" : "Next step")}
                </span>
              </li>
            )}
          </ol>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 lg:mt-auto lg:pt-10">
            <PillLink href={href}>{resultLabel}</PillLink>
            <Link
              href="/contact"
              className="text-[12px] font-semibold uppercase tracking-[0.18em] text-warm-white/60 underline-offset-4 transition-colors hover:text-gold-bright hover:underline"
            >
              Ask a specialist
            </Link>
          </div>
        </div>

        <div className="bg-night-card p-5 sm:p-8 lg:p-12">
          {step === 1 || !category ? (
            <div key="step-1">
              <p data-step-item className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-bright">
                Step 1, Where are you lighting?
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {categories.map((c) => {
                  const selected = c.slug === categorySlug;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      data-step-item
                      aria-pressed={selected}
                      onClick={() => {
                        setCategorySlug(c.slug);
                        setSpaceSlug(null);
                      }}
                      className={`group overflow-hidden rounded-2xl bg-night text-left ring-1 transition-all duration-300 ${
                        selected ? "ring-2 ring-gold-bright" : "ring-warm-white/10 hover:ring-warm-white/35"
                      }`}
                    >
                      <span className="relative block aspect-4/3 overflow-hidden">
                        <Image
                          src={c.image}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 16vw, 45vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                        />
                      </span>
                      <span className="flex items-center justify-between gap-2 px-4 py-3.5 text-[14px]">
                        {c.name}
                        <span
                          aria-hidden
                          className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            selected ? "border-gold-bright bg-gold-bright text-ink" : "border-warm-white/30"
                          }`}
                        >
                          {selected && (
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                              <path d="m5 12 5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div key="step-2">
              <div data-step-item className="flex items-center justify-between gap-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-bright">
                  Step 2, Which space?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategorySlug(null);
                    setSpaceSlug(null);
                  }}
                  className="inline-flex items-center gap-2 text-[12px] text-warm-white/60 transition-colors hover:text-warm-white"
                >
                  <ArrowIcon size={12} className="rotate-180" />
                  Change category
                </button>
              </div>
              <div className="relative mt-6 aspect-21/9 overflow-hidden rounded-2xl" data-step-item>
                <Image src={category.image} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                <div aria-hidden className="absolute inset-0 bg-linear-to-t from-night/80 to-transparent" />
                <p className="absolute bottom-4 left-5 font-serif text-[26px] font-light">{category.name}</p>
              </div>
              <ul className="mt-6 flex flex-wrap gap-2">
                {[{ slug: null, name: "Anywhere" }, ...spaces].map((s) => {
                  const selected = s.slug === spaceSlug;
                  return (
                    <li key={s.slug ?? "any"} data-step-item>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSpaceSlug(s.slug)}
                        className={`rounded-full border px-4 py-2.5 text-[13px] transition-colors duration-300 ${
                          selected
                            ? "border-gold-bright bg-gold-bright text-ink"
                            : "border-warm-white/20 text-warm-white/85 hover:border-warm-white/60"
                        }`}
                      >
                        {s.name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
