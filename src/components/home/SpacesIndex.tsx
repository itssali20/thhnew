"use client";

import { useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, useGSAP } from "@/lib/gsap";
import ArrowIcon from "@/components/ui/ArrowIcon";
import Eyebrow from "@/components/ui/Eyebrow";
import StaggerReveal from "@/components/ui/StaggerReveal";

export type IndexSpace = { id: string; name: string; href: string; image: string };

/**
 * Shop-by-Space as an editorial index. On pointer devices a framed preview
 * of the hovered space trails the cursor; touch screens get inline thumbnails.
 */
export default function SpacesIndex({ spaces }: { spaces: IndexSpace[] }) {
  const ref = useRef<HTMLElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const moveRef = useRef<{ x: (v: number) => void; y: (v: number) => void } | null>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const preview = previewRef.current;
      if (!preview) return;
      gsap.set(preview, { xPercent: 12, yPercent: -50, autoAlpha: 0, scale: 0.85 });
      moveRef.current = {
        x: gsap.quickTo(preview, "x", { duration: 0.7, ease: "power3" }),
        y: gsap.quickTo(preview, "y", { duration: 0.7, ease: "power3" }),
      };
    },
    { scope: ref }
  );

  function follow(e: PointerEvent) {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    moveRef.current?.x(e.clientX - box.left);
    moveRef.current?.y(e.clientY - box.top);
  }

  function showPreview(visible: boolean) {
    gsap.to(previewRef.current, {
      autoAlpha: visible ? 1 : 0,
      scale: visible ? 1 : 0.85,
      duration: 0.5,
      ease: "power3.out",
      overwrite: "auto",
    });
  }

  if (spaces.length === 0) return null;

  return (
    <section
      ref={ref}
      aria-labelledby="spaces-title"
      onPointerMove={follow}
      className="relative overflow-hidden bg-night text-warm-white"
    >
      <div className="mx-auto grid max-w-360 gap-14 px-5 py-28 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:px-14 lg:py-40">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Eyebrow>Shop by space</Eyebrow>
          <h2
            id="spaces-title"
            className="mt-6 font-serif text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.02] tracking-[-0.02em]"
          >
            Start with the room <em className="text-[#ead7b1]">you love.</em>
          </h2>
          <p className="mt-7 max-w-sm text-[15px] font-light leading-[1.8] text-warm-muted">
            From the walk to your front door to the last swim of the night, find the fixtures made for each part of
            your home.
          </p>
        </div>

        <StaggerReveal>
          <ul
            onPointerEnter={(e) => e.pointerType === "mouse" && showPreview(true)}
            onPointerLeave={() => showPreview(false)}
            className="border-t border-warm-white/12"
          >
            {spaces.map((s, i) => (
              <li key={s.id} data-stagger>
                <Link
                  href={s.href}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className="group flex items-center gap-5 border-b border-warm-white/12 py-6 transition-colors duration-300 hover:text-gold-bright focus-visible:text-gold-bright lg:py-7"
                >
                  <span className="w-8 shrink-0 font-serif text-[14px] italic text-warm-white/45">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-sm lg:hidden">
                    <Image src={s.image} alt="" fill sizes="56px" className="object-cover" />
                  </span>
                  <span className="flex-1 font-serif text-[clamp(1.6rem,3.2vw,2.75rem)] font-light leading-none tracking-[-0.01em] transition-transform duration-500 ease-[cubic-bezier(.2,.7,.2,1)] lg:group-hover:translate-x-3">
                    {s.name}
                  </span>
                  <ArrowIcon
                    size={18}
                    className="shrink-0 -translate-x-2 opacity-40 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </StaggerReveal>
      </div>

      <div
        ref={previewRef}
        aria-hidden
        className="pointer-events-none invisible absolute left-0 top-0 z-10 hidden aspect-4/5 w-72 overflow-hidden rounded-sm shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] lg:block"
      >
        {spaces.map((s, i) => (
          <Image
            key={s.id}
            src={s.image}
            alt=""
            fill
            sizes="288px"
            className={`object-cover transition-[opacity,transform] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] ${
              i === active ? "scale-100 opacity-100" : "scale-110 opacity-0"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
