"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

const STEPS = [
  { title: "Upload your space", body: "A façade, patio, living room or kitchen, from any angle." },
  { title: "Choose a direction", body: "Luxury modern, warm traditional, resort and more." },
  { title: "Shop the plan", body: "Quantities and Good, Better and Best budgets, built from our live catalogue." },
];

const COMPARE_IMAGE = "/showroom.png";

export default function DesignMySpace() {
  const [split, setSplit] = useState(50);

  return (
    <section aria-labelledby="design-heading" className="bg-[#15120e] px-5 py-20 sm:px-8 lg:px-14 lg:py-32">
      <div className="mx-auto grid max-w-360 items-center gap-12 lg:grid-cols-2 lg:gap-24">
        <div>
          <p className="mb-5 text-[12px] font-semibold uppercase tracking-[0.42em] text-gold-bright">Design My Space · AI</p>
          <h2
            id="design-heading"
            className="font-serif text-[clamp(2.25rem,4.6vw,4.25rem)] font-normal leading-[1.04] tracking-[-0.015em] text-warm-white text-balance"
          >
            Your room, reimagined in light.
          </h2>
          <p className="mt-7 max-w-125 text-[17px] font-light leading-[1.8] text-warm-muted">
            Upload a photo and our design assistant renders it with real THH fixtures, then builds a lighting plan you can
            add to your bag in one step.
          </p>
          <ol className="mt-11 border-t border-warm-white/12">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-6 border-b border-warm-white/12 py-5.5">
                <span className="w-8 shrink-0 font-serif text-[22px] text-gold-bright">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="text-[16px] font-semibold text-warm-white">{s.title}</p>
                  <p className="mt-1 text-[14px] text-warm-muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link
            href="/design/new"
            className="mt-10 inline-flex h-14 items-center gap-3 bg-gold-bright px-8 text-[13px] font-bold uppercase tracking-[0.16em] text-ink transition-colors duration-300 hover:bg-[#d9bc87]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V4M7 9l5-5 5 5" />
              <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
            </svg>
            Upload a Photo
          </Link>
        </div>

        <div>
          <div className="relative aspect-1448/1086 select-none overflow-hidden bg-[#0f0d0a]">
            <Image
              src={COMPARE_IMAGE}
              alt="The THH Living showroom lounge lit with wall sconces, string lights, landscape spots and ceiling fans"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
              <Image
                src={COMPARE_IMAGE}
                alt=""
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover grayscale-[0.85] brightness-[0.32] contrast-[0.9]"
              />
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 -ml-px w-0.5 bg-warm-white"
              style={{ left: `${split}%` }}
            >
              <span className="absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-warm-white text-ink shadow-[0_6px_24px_rgba(0,0,0,0.4)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
                </svg>
              </span>
            </div>
            <span className="absolute left-4 top-4 bg-[rgba(15,13,10,0.7)] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-warm-white">
              Your photo
            </span>
            <span className="absolute right-4 top-4 bg-gold-bright px-3 py-2 text-[11px] font-bold uppercase tracking-[0.2em] text-ink">
              Reimagined
            </span>
          </div>
          <label htmlFor="design-compare" className="mt-4 block text-[13px] text-warm-muted">
            Drag to compare
          </label>
          <input
            id="design-compare"
            type="range"
            min={0}
            max={100}
            value={split}
            onChange={(e) => setSplit(Number(e.target.value))}
            className="mt-1.5 h-7 w-full cursor-pointer accent-gold-bright"
          />
        </div>
      </div>
    </section>
  );
}
