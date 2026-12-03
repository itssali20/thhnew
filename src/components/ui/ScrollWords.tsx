"use client";

import { Fragment, useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";

/**
 * A paragraph whose words brighten one by one as it is scrolled through.
 * Wrap words in *asterisks* to set them in the italic accent.
 */
export default function ScrollWords({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        "[data-word]",
        { opacity: 0.14 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.12,
          scrollTrigger: { trigger: ref.current, start: "top 80%", end: "bottom 50%", scrub: 0.6 },
        }
      );
    },
    { scope: ref }
  );

  const words = parseWords(text);

  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span data-word className={w.accent ? "font-serif italic text-gold-bright" : undefined}>
            {w.text}
          </span>{" "}
        </Fragment>
      ))}
    </p>
  );
}

function parseWords(text: string): { text: string; accent: boolean }[] {
  const out: { text: string; accent: boolean }[] = [];
  let accent = false;
  for (const raw of text.split(" ")) {
    if (raw.startsWith("*")) accent = true;
    out.push({ text: raw.replace(/\*/g, ""), accent });
    if (raw.endsWith("*")) accent = false;
  }
  return out;
}
