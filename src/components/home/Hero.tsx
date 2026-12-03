"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import PillLink from "@/components/ui/PillLink";
import Eyebrow from "@/components/ui/Eyebrow";
import { gsap, useGSAP, prefersReducedMotion, EASE_EXPO } from "@/lib/gsap";

const LIT = "/enhanced-house.png";
const UNLIT = "/home/house-lights-off.jpg";
const ALT = "A modern cantilevered home above the city at dusk, its terraces and pool lit in warm architectural light";

const HEADLINE: { text: string; accent?: boolean }[] = [{ text: "Architecture," }, { text: "after dark.", accent: true }];

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const [lit, setLit] = useState(true);

  useGSAP(
    () => {
      const q = gsap.utils.selector(ref);
      if (prefersReducedMotion()) {
        gsap.set(q("[data-motion]"), { autoAlpha: 1 });
        return;
      }

      gsap
        .timeline({ defaults: { ease: EASE_EXPO } })
        .fromTo(q("[data-hero-media]"), { scale: 1.12 }, { scale: 1, duration: 3.4, ease: "power2.out" }, 0)
        .fromTo(q("[data-lights]"), { opacity: 0 }, { opacity: 1, duration: 2.4, ease: "power2.inOut" }, 0.9)
        .set(q("[data-hero-title]"), { autoAlpha: 1 }, 0.35)
        .from(q("[data-hero-line]"), { yPercent: 112, duration: 1.5, stagger: 0.12 }, 0.35)
        .fromTo(
          q("[data-hero-in]"),
          { y: 28, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 1.2, stagger: 0.1 },
          0.95
        );

      const scroll = { trigger: ref.current, start: "top top", end: "bottom top", scrub: true };
      gsap.to(q("[data-hero-parallax]"), { yPercent: 16, ease: "none", scrollTrigger: scroll });
      gsap.to(q("[data-hero-content]"), { yPercent: -18, autoAlpha: 0, ease: "none", scrollTrigger: scroll });
    },
    { scope: ref }
  );

  function toggleLights() {
    const next = !lit;
    setLit(next);
    gsap.to(ref.current?.querySelector("[data-lights]") ?? [], {
      opacity: next ? 1 : 0,
      duration: prefersReducedMotion() ? 0 : 1.4,
      ease: "power2.inOut",
      overwrite: true,
    });
  }

  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      className="relative isolate flex h-svh max-h-280 min-h-160 flex-col overflow-hidden bg-[#0b0c10] text-warm-white"
    >
      <div data-hero-parallax className="absolute inset-0 -z-10">
        <div data-hero-media className="absolute inset-0">
          <Image src={UNLIT} alt="" fill priority sizes="100vw" className="object-cover object-[center_42%]" />
          <div data-lights className="absolute inset-0">
            <Image src={LIT} alt={ALT} fill priority sizes="100vw" className="object-cover object-[center_42%]" />
          </div>
        </div>
      </div>
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(11,12,16,0.7)_0%,rgba(11,12,16,0)_28%,rgba(11,12,16,0)_52%,rgba(11,12,16,0.85)_88%,var(--color-night)_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_85%,rgba(11,12,16,0.75),transparent_60%)]"
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-3/4 bg-linear-to-t from-night via-night/60 to-transparent lg:hidden" />

      <div
        data-hero-content
        className="mx-auto flex w-full max-w-360 flex-1 flex-col justify-end px-5 pb-8 pt-36 sm:px-8 lg:px-14 lg:pb-12"
      >
        <div data-hero-in data-motion className="invisible mb-6">
          <Eyebrow>THH Living</Eyebrow>
        </div>

        <h1
          id="hero-title"
          data-hero-title
          data-motion
          className="invisible font-serif text-[clamp(3.25rem,9vw,8.5rem)] font-normal leading-[0.94] tracking-[-0.025em]"
        >
          {HEADLINE.map((line) => (
            <span key={line.text} className="block overflow-hidden pb-[0.06em]">
              <span
                data-hero-line
                className={`block ${line.accent ? "italic text-[#ead7b1]" : ""}`}
              >
                {line.text}
              </span>
            </span>
          ))}
        </h1>

        <div className="mt-8 flex flex-col gap-10 lg:mt-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p
              data-hero-in
              data-motion
              className="invisible text-[16px] font-light leading-[1.75] text-warm-white/80 lg:text-[18px]"
            >
              Architectural outdoor lighting, landscape systems, ceiling fans and kitchen &amp; bath, curated for
              homes that come alive at night.
            </p>
            <div data-hero-in data-motion className="invisible mt-9 flex flex-wrap gap-3">
              <PillLink href="/collections">Shop the Collection</PillLink>
              <PillLink href="/design" variant="outline-light">
                Design My Space
              </PillLink>
            </div>
          </div>

          <div data-hero-in data-motion className="invisible flex items-center justify-between gap-6 lg:flex-col lg:items-end">
            <button
              type="button"
              onClick={toggleLights}
              aria-pressed={lit}
              className="group flex items-center gap-4 rounded-full border border-warm-white/20 bg-night/30 py-1.5 pl-5 pr-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-warm-white/90 backdrop-blur-md transition-colors duration-300 hover:border-warm-white/50"
            >
              <span>
                Lights <span className="inline-block w-7 text-left">{lit ? "on" : "off"}</span>
              </span>
              <span
                aria-hidden
                className={`relative h-7 w-12 rounded-full transition-colors duration-500 ${lit ? "bg-gold-bright/30" : "bg-warm-white/10"}`}
              >
                <span
                  className={`absolute left-1 top-1 size-5 rounded-full transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${
                    lit
                      ? "translate-x-5 bg-gold-bright shadow-[0_0_18px_4px_rgba(203,170,114,0.55)]"
                      : "bg-warm-white/60"
                  }`}
                />
              </span>
            </button>
            <span className="flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-warm-white/55">
              Scroll
              <span aria-hidden className="relative h-px w-14 overflow-hidden bg-warm-white/20">
                <span className="animate-scroll-cue absolute inset-y-0 left-0 w-1/2 bg-gold-bright" />
              </span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

