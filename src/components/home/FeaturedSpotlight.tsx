import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";

function QualityIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.3L12 14.1 7.2 16.6l.9-5.3L4.2 7.7l5.4-.8L12 2z" />
    </svg>
  );
}

function WeatherIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 13a4 4 0 1 0-8 0" />
      <path d="M12 3v2M5 8l1.5 1M19 8l-1.5 1M3 16h18M6 20h12" />
    </svg>
  );
}

function AmbientIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </svg>
  );
}

const features: { icon: ReactNode; title: string; body: string }[] = [
  {
    icon: <QualityIcon />,
    title: "Premium Quality",
    body: "Crafted with high-grade aluminum and hand-poured bubble glass, built to last.",
  },
  {
    icon: <WeatherIcon />,
    title: "Weather Resistant",
    body: "Wet-location rated to withstand rain, wind and harsh outdoor conditions.",
  },
  {
    icon: <AmbientIcon />,
    title: "Warm Ambient Light",
    body: "A soft 3000K glow creates an elegant atmosphere for any exterior space.",
  },
];

const specs: [string, string][] = [
  ["Material", "Aluminum + Bubble Glass"],
  ["Finish", "Matte Black"],
  ["Light Source", "Integrated LED"],
  ["Wattage", "12W · 800 lm"],
  ["Color Temp", "3000K Warm White"],
  ["Rating", "ETL · Wet Location"],
];

export default function FeaturedSpotlight() {
  return (
    <section className="bg-[#F5F1E8]">
      <div className="grid grid-cols-1 lg:grid-cols-2">

        {/* Left: hero product image */}
        <Reveal variant="fade-left" className="relative min-h-[340px] lg:min-h-[520px] bg-night-soft">
          <div className="absolute inset-0 img-zoom">
            <Image
              src="/products/bubble-glass-wall-sconce/alt-1.png"
              alt="Bubble Glass Exterior Wall Sconce"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-night/40 to-transparent" />
          {/* dimension callout */}
          <div className="absolute bottom-8 right-8 text-right">
            <p className="font-serif text-[15px] text-warm-white/90 leading-tight">15.7&Prime;</p>
            <p className="text-[11px] tracking-[0.22em] uppercase text-warm-muted">40 cm</p>
          </div>
        </Reveal>

        {/* Right: details */}
        <Reveal variant="fade-right" delay={120} className="flex items-center px-6 sm:px-10 lg:px-14 xl:px-20 py-9 lg:py-12">
          <div className="w-full max-w-xl">
            <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-6">
              Outdoor Collection
            </p>
            <h2 className="font-serif text-[30px] lg:text-[42px] font-light text-black leading-[1.05] tracking-tight mb-5">
              Bubble Glass<br />Wall Light
            </h2>
            <span className="block h-px w-16 bg-gold-soft/70 mb-7" />
            <p className="font-serif italic text-[20px] lg:text-[22px] font-light text-[#A06617] mb-5">
              Light that elevates every detail.
            </p>
            <p className="text-[15px] lg:text-base font-normal text-[#6F6555] leading-[1.8] mb-7 max-w-md">
              A perfect balance of modern architecture and timeless design. The
              Bubble Glass Wall Light brings a sophisticated glow to any outdoor
              space, refined down to the last seam.
            </p>

            {/* Feature rows */}
            <div className="space-y-4 mb-7">
              {features.map((f) => (
                <div key={f.title} className="flex gap-5">
                  <span className="text-gold-soft flex-shrink-0 mt-0.5">{f.icon}</span>
                  <div>
                    <p className="text-[11px] tracking-[0.24em] uppercase font-medium text-warm-white mb-1.5">
                      {f.title}
                    </p>
                    <p className="text-[15px] font-normal text-[#6F6555] leading-[1.8] max-w-sm">
                      {f.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Spec chips */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 border-t border-hairline pt-6 mb-7">
              {specs.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 border-b border-hairline/60 pb-2.5">
                  <span className="text-[11px] tracking-[0.24em] uppercase font-light text-[#6F6555]">{k}</span>
                  <span className="text-[11px] font-light text-[#6F6555] text-right">{v}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/products/bubble-glass-wall-sconce"
                className="group inline-flex items-center justify-center gap-3 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4.5 hover:bg-gold-soft transition-colors duration-300"
              >
                View Product
                <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
              </Link>
              <Link
                href="/collections?category=outdoor"
                className="inline-flex items-center justify-center border border-warm-white/30 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-9 py-4.5 hover:border-gold-soft hover:text-gold-soft transition-colors duration-300"
              >
                Shop Outdoor
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
