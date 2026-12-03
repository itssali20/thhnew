"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import ArrowIcon from "@/components/ui/ArrowIcon";

const LIT = "/enhanced-house.png";
const UNLIT = "/home/house-lights-off.jpg";

type Hotspot = { x: number; y: number; title: string; body: string; href: string; cta: string };

/** Positions are percentages of the source photo (1398 × 1125), so they stay on their fixtures at any crop. */
const HOTSPOTS: Hotspot[] = [
  {
    x: 52,
    y: 28,
    title: "Linear cove lighting",
    body: "A continuous warm line that traces the architecture.",
    href: "/collections?category=outdoor",
    cta: "Shop outdoor",
  },
  {
    x: 88.5,
    y: 37.5,
    title: "Recessed soffit lights",
    body: "Glare-free downlights that wash terraces in soft light.",
    href: "/collections?category=outdoor",
    cta: "Shop outdoor",
  },
  {
    x: 68.5,
    y: 59,
    title: "Wall-grazing uplights",
    body: "Low spots that pull texture out of stone and timber.",
    href: "/collections?category=landscape",
    cta: "Shop landscape",
  },
  {
    x: 76.5,
    y: 83,
    title: "Pool & step lights",
    body: "Small points of light that make water and edges safe to read.",
    href: "/collections?category=landscape",
    cta: "Shop landscape",
  },
];

export default function HeroScene({ children }: { children: ReactNode }) {
  const lightsRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState(true);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !rootRef.current?.querySelector("[data-hotspot-open]")?.contains(e.target as Node)) {
        setOpen(null);
      }
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [open]);

  function toggleLights() {
    const next = !lit;
    setLit(next);
    gsap.to(lightsRef.current, {
      opacity: next ? 1 : 0,
      duration: prefersReducedMotion() ? 0 : 1.3,
      ease: "power2.inOut",
      overwrite: true,
    });
  }

  return (
    <div ref={rootRef} className="absolute inset-0">
      <div className="absolute left-1/2 top-1/2 aspect-1398/1125 min-h-full min-w-full -translate-x-1/2 -translate-y-1/2">
        <Image src={UNLIT} alt="" fill priority sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover" />
        <div ref={lightsRef} data-lights className="absolute inset-0">
          <Image
            src={LIT}
            alt="A modern home above the city at dusk, its terraces, soffits and pool lit in warm architectural light"
            fill
            priority
            sizes="(min-width: 1024px) 66vw, 100vw"
            className="object-cover"
          />
        </div>

        <ul className="hidden lg:block">
          {HOTSPOTS.map((h, i) => {
            const isOpen = open === i;
            const left = h.x > 60;
            return (
              <li
                key={h.title}
                data-hotspot
                data-motion
                {...(isOpen ? { "data-hotspot-open": "" } : {})}
                className="invisible absolute z-20 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  aria-label={`${h.title}, show details`}
                  className="group relative flex size-8 items-center justify-center rounded-full"
                >
                  <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-warm-white/35 [animation-duration:2.4s]" />
                  <span
                    aria-hidden
                    className={`relative flex size-7 items-center justify-center rounded-full border border-warm-white/70 backdrop-blur-sm transition-colors duration-300 ${
                      isOpen ? "bg-warm-white" : "bg-night/40 group-hover:bg-warm-white/90"
                    }`}
                  >
                    <span
                      className={`size-2 rounded-full transition-colors ${isOpen ? "bg-ink" : "bg-warm-white group-hover:bg-ink"}`}
                    />
                  </span>
                </button>
                {isOpen && (
                  <div
                    role="dialog"
                    aria-label={h.title}
                    className={`absolute top-1/2 w-64 -translate-y-1/2 rounded-2xl border border-warm-white/15 bg-night/85 p-5 text-warm-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl ${
                      left ? "right-11" : "left-11"
                    }`}
                  >
                    <p className="font-serif text-[19px] leading-tight">{h.title}</p>
                    <p className="mt-2 text-[13px] font-light leading-relaxed text-warm-white/70">{h.body}</p>
                    <Link
                      href={h.href}
                      className="group/cta mt-4 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-bright"
                    >
                      {h.cta}
                      <ArrowIcon className="transition-transform duration-300 group-hover/cta:translate-x-1" />
                    </Link>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(11,12,16,0.78)_0%,rgba(11,12,16,0.35)_42%,rgba(11,12,16,0)_62%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(11,12,16,0.85)_0%,rgba(11,12,16,0)_45%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-[#0b0c10] via-[#0b0c10]/70 to-transparent lg:hidden"
      />

      {children}

      <button
        type="button"
        onClick={toggleLights}
        aria-pressed={lit}
        data-hero-in
        data-motion
        className="invisible absolute right-4 top-4 z-30 flex items-center gap-3 rounded-full border border-warm-white/20 bg-night/40 py-1.5 pl-4 pr-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-warm-white backdrop-blur-md transition-colors hover:border-warm-white/50 lg:right-5 lg:top-5"
      >
        <span>
          Lights <span className="inline-block w-6 text-left">{lit ? "on" : "off"}</span>
        </span>
        <span aria-hidden className={`relative h-6 w-10 rounded-full transition-colors duration-500 ${lit ? "bg-gold-bright/35" : "bg-warm-white/10"}`}>
          <span
            className={`absolute left-1 top-1 size-4 rounded-full transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${
              lit ? "translate-x-4 bg-gold-bright shadow-[0_0_16px_4px_rgba(203,170,114,0.6)]" : "bg-warm-white/60"
            }`}
          />
        </span>
      </button>
    </div>
  );
}
