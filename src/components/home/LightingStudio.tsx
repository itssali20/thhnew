"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

const TEMPERATURES = [
  { kelvin: 2700, label: "2700K", note: "Candlelight", rgb: "255,146,48" },
  { kelvin: 3000, label: "3000K", note: "Warm white", rgb: "255,176,92" },
  { kelvin: 4000, label: "4000K", note: "Neutral", rgb: "255,222,186" },
  { kelvin: 5000, label: "5000K", note: "Daylight", rgb: "196,218,255" },
] as const;

export default function LightingStudio() {
  const [kelvin, setKelvin] = useState<number>(3000);
  const [level, setLevel] = useState(72);

  const temp = TEMPERATURES.find((t) => t.kelvin === kelvin) ?? TEMPERATURES[1];
  const lv = level / 100;

  return (
    <section aria-labelledby="studio-heading" className="bg-night px-5 py-20 sm:px-8 lg:px-14 lg:py-32">
      <div className="mx-auto max-w-360">
        <div className="mb-12 grid items-end gap-8 lg:grid-cols-2 lg:gap-10">
          <div>
            <p className="mb-5 text-[12px] font-semibold uppercase tracking-[0.42em] text-gold-bright">Lighting Studio</p>
            <h2
              id="studio-heading"
              className="font-serif text-[clamp(2.25rem,4.6vw,4.25rem)] font-normal leading-[1.04] tracking-[-0.015em] text-warm-white"
            >
              See it lit <em className="text-[#e7d3ae]">before</em> you buy.
            </h2>
          </div>
          <p className="max-w-130 text-[17px] font-light leading-[1.8] text-warm-muted">
            Change the colour temperature and intensity on a real THH installation. Our 5CCT fixtures switch between
            these same settings with a selector on the fixture.
          </p>
        </div>

        <div className="relative aspect-4/3 overflow-hidden bg-[#0f0d0a] sm:aspect-1000/429">
          <Image
            src="/scenes/modern-home-dusk.jpg"
            alt={`Modern glass home at night lit by linear wall sconces, previewed at ${temp.label} and ${level}% intensity`}
            fill
            sizes="(max-width: 1440px) 100vw, 1440px"
            className="object-cover transition-[filter] duration-700"
            style={{ filter: `brightness(${(0.45 + lv * 0.75).toFixed(2)}) saturate(${(0.85 + lv * 0.3).toFixed(2)})` }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-all duration-700"
            style={{ background: `rgb(${temp.rgb})`, opacity: 0.25 + lv * 0.5 }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-screen transition-all duration-700"
            style={{
              background: `radial-gradient(ellipse at 56% 52%, rgba(${temp.rgb},${(lv * 0.32).toFixed(2)}) 0%, rgba(${temp.rgb},0) 55%), radial-gradient(ellipse at 88% 50%, rgba(${temp.rgb},${(lv * 0.26).toFixed(2)}) 0%, rgba(${temp.rgb},0) 30%)`,
            }}
          />
          <p
            aria-live="polite"
            className="absolute left-5 top-5 inline-flex items-center gap-2.5 bg-[rgba(15,13,10,0.66)] px-4 py-2.5 text-[13px] font-semibold uppercase tracking-[0.14em] text-warm-white backdrop-blur-md"
          >
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: `rgb(${temp.rgb})` }} />
            {temp.label} · {level}%
          </p>
        </div>

        <div className="grid gap-8 border-t border-warm-white/10 pt-8 md:grid-cols-2 lg:grid-cols-3 lg:gap-12">
          <fieldset className="min-w-0">
            <legend className="mb-3.5 text-[12px] font-semibold uppercase tracking-[0.24em] text-warm-muted">
              Colour temperature
            </legend>
            <div className="grid grid-cols-4 gap-2">
              {TEMPERATURES.map((t) => {
                const active = t.kelvin === kelvin;
                return (
                  <button
                    key={t.kelvin}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setKelvin(t.kelvin)}
                    className={`min-h-16 border px-2 py-2.5 text-left transition-colors duration-300 ${
                      active
                        ? "border-gold-bright bg-gold-bright text-ink"
                        : "border-warm-white/20 text-warm-white hover:border-warm-white/50"
                    }`}
                  >
                    <span className="block text-[15px] font-semibold">{t.label}</span>
                    <span className="mt-0.5 block text-[12px] opacity-85">{t.note}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="studio-level"
              className="mb-5 flex justify-between text-[12px] font-semibold uppercase tracking-[0.24em] text-warm-muted"
            >
              <span>Intensity</span>
              <span className="text-warm-white">{level}%</span>
            </label>
            <input
              id="studio-level"
              type="range"
              min={10}
              max={100}
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
              className="h-7 w-full cursor-pointer accent-gold-bright"
            />
            <div className="mt-1.5 flex justify-between text-[12px] text-warm-muted">
              <span>Moonlit</span>
              <span>Full output</span>
            </div>
          </div>

          <div className="flex flex-col justify-end gap-2.5 md:col-span-2 lg:col-span-1">
            <Link
              href="/collections?category=outdoor"
              className="group inline-flex h-14 items-center justify-between gap-3 bg-gold-bright px-6 text-[13px] font-bold uppercase tracking-[0.16em] text-ink transition-colors duration-300 hover:bg-[#d9bc87]"
            >
              Shop Outdoor Lighting
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
