"use client";

import { useRef, type ReactNode } from "react";
import { gsap, SplitText, useGSAP, prefersReducedMotion, EASE_EXPO } from "@/lib/gsap";

type HeadingTag = "h1" | "h2" | "h3";

/**
 * Heading whose lines rise out of a mask as it scrolls into view. Ships with
 * `data-motion` (hidden until GSAP runs; the page's noscript rule shows it).
 */
export default function TextReveal({
  as: Tag = "h2",
  id,
  children,
  className = "",
  delay = 0,
}: {
  as?: HeadingTag;
  id?: string;
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (prefersReducedMotion()) {
        gsap.set(el, { autoAlpha: 1 });
        return;
      }
      SplitText.create(el, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit(self) {
          gsap.set(el, { autoAlpha: 1 });
          return gsap.from(self.lines, {
            yPercent: 110,
            duration: 1.3,
            ease: EASE_EXPO,
            stagger: 0.1,
            delay,
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          });
        },
      });
    },
    { scope: ref }
  );

  return (
    <Tag ref={ref} id={id} data-motion className={`invisible ${className}`}>
      {children}
    </Tag>
  );
}
