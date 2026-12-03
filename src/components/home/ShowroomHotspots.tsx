"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

export type Hotspot = {
  id: string;
  x: number;
  y: number;
  kicker: string;
  title: string;
  body: string;
  href: string;
};

export default function ShowroomHotspots({
  image,
  alt,
  hotspots,
}: {
  image: string;
  alt: string;
  hotspots: Hotspot[];
}) {
  const [active, setActive] = useState<string | null>(hotspots[0]?.id ?? null);

  return (
    <div className="relative aspect-2400/1714 w-full overflow-hidden bg-ink">
      <Image src={image} alt={alt} fill sizes="(max-width: 1440px) 100vw, 1440px" className="object-cover" />
      {hotspots.map((h) => {
        const open = h.id === active;
        const cardSide = h.x > 55 ? { right: `${100 - h.x + 3}%` } : { left: `${h.x + 3}%` };
        return (
          <div key={h.id}>
            <button
              type="button"
              aria-label={h.title}
              aria-expanded={open}
              aria-controls={`hotspot-${h.id}`}
              onClick={() => setActive(open ? null : h.id)}
              className={`absolute z-10 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ivory transition-colors duration-300 animate-hotspot ${
                open ? "bg-gold-bright" : "bg-ivory/90 hover:bg-ivory"
              }`}
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
            >
              <span aria-hidden className="size-2.5 rounded-full bg-ink" />
            </button>
            {open && (
              <div
                id={`hotspot-${h.id}`}
                className="absolute z-20 w-52 bg-ivory p-5 text-ink shadow-[0_20px_50px_rgba(0,0,0,0.35)] animate-fade-in sm:w-70"
                style={{ top: `${Math.min(h.y, 58)}%`, ...cardSide }}
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold-ink">{h.kicker}</p>
                <p className="mt-2 font-serif text-[20px] leading-tight sm:text-[22px]">{h.title}</p>
                <p className="mt-2 hidden text-[14px] leading-relaxed text-ink-muted sm:block">{h.body}</p>
                <Link
                  href={h.href}
                  className="mt-3.5 inline-flex gap-2 border-b border-ink pb-1 text-[12px] font-bold uppercase tracking-[0.16em] transition-colors hover:border-gold-ink hover:text-gold-ink"
                >
                  Shop now <span aria-hidden>→</span>
                </Link>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
