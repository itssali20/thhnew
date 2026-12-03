"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";

const AFTER = "/housee.png";
const BEFORE = "/home/terrace-lights-off.jpg";

const STEPS = [
  { title: "Send a photo", body: "Snap your façade, garden or terrace from your phone." },
  { title: "Get your plan", body: "Fixtures, placement, quantities and a budget, designed for your home." },
  { title: "Order in one go", body: "Every product in your plan, ready to add to your bag." },
];

const START = 50;

/** Design My Space pitch with a draggable lights-off / lights-on comparison. */
export default function DesignPlan() {
  const ref = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function setSplit(value: number) {
    frameRef.current?.style.setProperty("--split", `${value}%`);
    if (inputRef.current) inputRef.current.value = String(Math.round(value));
  }

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const probe = { v: 88 };
      setSplit(probe.v);
      gsap.to(probe, {
        v: START,
        duration: 1.8,
        ease: "power3.inOut",
        onUpdate: () => setSplit(probe.v),
        scrollTrigger: { trigger: frameRef.current, start: "top 70%", once: true },
      });
    },
    { scope: ref }
  );

  return (
    <section ref={ref} aria-labelledby="plan-title" className="bg-night text-warm-white">
      <div className="mx-auto grid max-w-400 items-center gap-12 px-3 py-24 sm:px-4 lg:grid-cols-12 lg:gap-14 lg:py-32">
        <div
          ref={frameRef}
          className="relative aspect-4/3 overflow-hidden rounded-[28px] select-none [--split:50%] lg:col-span-7 lg:aspect-16/11"
        >
          <Image src={AFTER} alt="A terrace lit with warm wall-grazing, step and soffit lights" fill sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover" />
          <div className="absolute inset-0 [clip-path:inset(0_calc(100%-var(--split))_0_0)]">
            <Image src={BEFORE} alt="The same terrace before lighting, dark and flat" fill sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover" />
          </div>
          <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-night/60 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] backdrop-blur">
            Your photo
          </span>
          <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-gold-bright px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink">
            Your THH plan
          </span>
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-(--split) w-px -translate-x-1/2 bg-warm-white/80">
            <span className="absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-1 rounded-full bg-warm-white text-ink shadow-[0_10px_30px_rgba(0,0,0,0.4)]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="m9 6-6 6 6 6M15 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <input
            ref={inputRef}
            type="range"
            min={0}
            max={100}
            defaultValue={START}
            onInput={(e) => setSplit(Number(e.currentTarget.value))}
            aria-label="Compare the terrace before and after lighting"
            className="absolute inset-0 h-full w-full cursor-ew-resize appearance-none bg-transparent opacity-0"
          />
        </div>

        <div className="lg:col-span-5 lg:pl-4">
          <Eyebrow>Design My Space</Eyebrow>
          <h2
            id="plan-title"
            className="mt-6 font-serif text-[clamp(2.3rem,4.4vw,4.1rem)] font-light leading-[1.04] tracking-[-0.02em]"
          >
            Send us a photo. <em className="text-[#ead7b1]">Get a lighting plan.</em>
          </h2>
          <p className="mt-6 max-w-md text-[15px] font-light leading-[1.8] text-warm-muted">
            Our designers turn a single picture of your home into a complete plan, so you can see the evening before you
            buy a single fixture.
          </p>

          <ol className="mt-10 grid gap-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-5 rounded-2xl border border-warm-white/8 bg-night-card/60 p-5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold-bright/15 font-serif text-[14px] text-gold-bright">
                  {i + 1}
                </span>
                <span>
                  <span className="block text-[15px] font-medium">{s.title}</span>
                  <span className="mt-1 block text-[14px] font-light leading-relaxed text-warm-muted">{s.body}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
            <PillLink href="/design/new">Start My Plan</PillLink>
            <Link
              href="/design/gallery"
              className="text-[12px] font-semibold uppercase tracking-[0.18em] text-warm-white/65 underline-offset-4 transition-colors hover:text-gold-bright hover:underline"
            >
              See past designs
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
