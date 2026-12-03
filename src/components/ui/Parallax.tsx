"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";

/** Clips its content and drifts it vertically against the scroll. `amount` is a percentage of its height. */
export default function Parallax({
  children,
  className = "",
  amount = 8,
}: {
  children: ReactNode;
  className?: string;
  amount?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        "[data-parallax-layer]",
        { yPercent: -amount },
        {
          yPercent: amount,
          ease: "none",
          scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true },
        }
      );
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <div data-parallax-layer className="absolute inset-x-0 -inset-y-[12%]">
        {children}
      </div>
    </div>
  );
}
