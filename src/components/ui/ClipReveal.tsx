"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";

/**
 * Opens from an inset, rounded frame to full bleed as it scrolls into view,
 * while its `[data-clip-media]` layer settles from a slight zoom.
 */
export default function ClipReveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const scrollTrigger = { trigger: ref.current, start: "top 85%", end: "top 15%", scrub: 0.6 };
      gsap.fromTo(
        ref.current,
        { clipPath: "inset(9% 7% 9% 7% round 18px)" },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger }
      );
      gsap.fromTo("[data-clip-media]", { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      {children}
    </div>
  );
}
