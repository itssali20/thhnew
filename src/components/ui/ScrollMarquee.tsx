"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";

const COPIES = 4;

/** Oversized display line that slides sideways with the scroll. Decorative; give the section a real heading. */
export default function ScrollMarquee({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        "[data-marquee-row]",
        { xPercent: 0 },
        {
          xPercent: -100 / COPIES,
          ease: "none",
          scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 0.8 },
        }
      );
    },
    { scope: ref }
  );

  return (
    <div ref={ref} aria-hidden className="overflow-hidden">
      <div data-marquee-row className="flex w-max items-center">
        {Array.from({ length: COPIES }, (_, i) => (
          <span key={i} className="flex items-center whitespace-nowrap">
            <span
              className={`px-6 font-serif text-[clamp(4rem,12vw,11rem)] font-light leading-none tracking-[-0.03em] lg:px-10 ${
                i % 2 ? "italic text-[#ead7b1]" : ""
              }`}
            >
              {text}
            </span>
            <span className="text-[clamp(1.5rem,3vw,2.75rem)] text-gold-bright">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
