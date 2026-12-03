"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";

/**
 * Entrance timeline + scroll parallax for the homepage hero. Targets are
 * marked with data attributes in the server-rendered markup:
 *   data-hero-zoom      image layer, settles from a slow push-in
 *   data-hero-parallax  image layer, drifts as the hero scrolls away
 *   data-hero-title     headline, its [data-hero-word] spans rise in turn
 *   data-hero-reveal    everything else, fades up in document order
 *   data-hero-content   copy block, eases up and dims on scroll
 * Revealed elements ship with `invisible` so nothing flashes before hydration.
 */
export default function HeroMotion({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(ref);
      const title = q("[data-hero-title]");
      const reveal = q("[data-hero-reveal]");

      if (prefersReducedMotion()) {
        gsap.set([...title, ...reveal], { autoAlpha: 1 });
        return;
      }

      gsap
        .timeline({ defaults: { ease: "power4.out" } })
        .fromTo(q("[data-hero-zoom]"), { scale: 1.14 }, { scale: 1, duration: 2.8, ease: "power2.out" }, 0)
        .set(title, { autoAlpha: 1 }, 0.2)
        .fromTo(q("[data-hero-word]"), { yPercent: 115 }, { yPercent: 0, duration: 1.25, stagger: 0.08 }, 0.2)
        .fromTo(reveal, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.12 }, 0.55);

      const scroll = { trigger: ref.current, start: "top top", end: "bottom top", scrub: true };
      gsap.to(q("[data-hero-parallax]"), { yPercent: 14, ease: "none", scrollTrigger: scroll });
      gsap.to(q("[data-hero-content]"), { yPercent: -10, opacity: 0.25, ease: "none", scrollTrigger: scroll });
    },
    { scope: ref }
  );

  return (
    <section ref={ref} className={className}>
      {children}
    </section>
  );
}
