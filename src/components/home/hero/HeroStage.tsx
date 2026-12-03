"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, prefersReducedMotion, EASE_EXPO } from "@/lib/gsap";

/**
 * Hero entrance: the bento cards rise in, the headline lines unmask, the
 * scene's lights come on and the hotspots pop in. Animated elements carry
 * `data-motion` and start invisible.
 */
export default function HeroStage({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(ref);
      if (prefersReducedMotion()) {
        gsap.set(q("[data-motion]"), { autoAlpha: 1 });
        return;
      }
      gsap
        .timeline({ defaults: { ease: EASE_EXPO } })
        .fromTo(
          q("[data-hero-card]"),
          { autoAlpha: 0, y: 48, scale: 0.97 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 1.4, stagger: 0.12 },
          0
        )
        .fromTo(q("[data-lights]"), { opacity: 0 }, { opacity: 1, duration: 2.2, ease: "power2.inOut" }, 0.8)
        .set(q("[data-hero-title]"), { autoAlpha: 1 }, 0.3)
        .from(q("[data-hero-line]"), { yPercent: 115, duration: 1.4, stagger: 0.1 }, 0.3)
        .fromTo(q("[data-hero-in]"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 }, 0.75)
        .fromTo(
          q("[data-hotspot]"),
          { autoAlpha: 0, scale: 0 },
          { autoAlpha: 1, scale: 1, duration: 0.8, stagger: 0.12, ease: "back.out(2)" },
          2.2
        );
    },
    { scope: ref }
  );

  return (
    <section ref={ref} aria-labelledby="hero-title" className={className}>
      {children}
    </section>
  );
}
