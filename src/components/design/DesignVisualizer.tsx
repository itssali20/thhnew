"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { renderDesignPhoto } from "@/actions/design";
import { formatPrice } from "@/lib/utils";
import {
  RENDER_SPECS,
  LIGHT_LAYOUT,
  glowColor,
  type RenderSpec,
} from "@/lib/design/render-specs";

type Direction = {
  key: string;
  label: string;
  tagline?: string;
  temperature?: string;
  accent?: string;
};

export type VisualizerProduct = {
  slug: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
};

export default function DesignVisualizer({
  projectId,
  photoUrl,
  directions,
  products = [],
}: {
  projectId: string;
  photoUrl: string;
  directions: readonly Direction[];
  /** The real THH Living fixtures this design uses, shown shoppable under the render. */
  products?: VisualizerProduct[];
}) {
  const usable = directions.filter((d) => RENDER_SPECS[d.key]);
  const [activeKey, setActiveKey] = useState(usable[0]?.key ?? "luxury-modern");
  const [pos, setPos] = useState(50);
  const [aiImage, setAiImage] = useState<string | null>(null);
  const [source, setSource] = useState<"ai" | "simulated">("simulated");
  const [pending, startTransition] = useTransition();
  const dragging = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const spec: RenderSpec = RENDER_SPECS[activeKey] ?? RENDER_SPECS["luxury-modern"];

  // Ask the server for a real AI render; falls back to the live simulation.
  useEffect(() => {
    let cancelled = false;
    setAiImage(null);
    startTransition(async () => {
      const res = await renderDesignPhoto(projectId, photoUrl, activeKey);
      if (cancelled) return;
      setAiImage(res.imageUrl);
      setSource(res.source);
    });
    return () => {
      cancelled = true;
    };
  }, [activeKey, photoUrl, projectId]);

  function moveFromClientX(clientX: number) {
    const box = boxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(100, Math.max(0, pct)));
  }

  return (
    <div>
      {/* Direction tabs */}
      <div className="flex flex-wrap gap-2 mb-5">
        {usable.map((d, i) => {
          const active = d.key === activeKey;
          return (
            <button
              key={d.key}
              type="button"
              onClick={() => setActiveKey(d.key)}
              className={`text-[11px] tracking-[0.16em] uppercase font-light px-4 py-2 rounded-full border transition-colors ${
                active
                  ? "border-gold-soft bg-gold-soft text-night"
                  : "border-hairline text-warm-muted hover:border-warm-dim hover:text-warm-white"
              }`}
            >
              {String.fromCharCode(65 + i)} · {d.label}
            </button>
          );
        })}
      </div>

      {/* Before / After stage */}
      <div
        ref={boxRef}
        className="relative aspect-[4/3] w-full select-none overflow-hidden rounded-sm border border-hairline bg-night-card touch-none"
        onPointerDown={(e) => {
          dragging.current = true;
          moveFromClientX(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && moveFromClientX(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerLeave={() => (dragging.current = false)}
      >
        {/* BEFORE (original daytime photo) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl} alt="Your space, before" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
        <span className="absolute bottom-3 left-3 z-20 rounded-full bg-night/70 px-3 py-1 text-[10px] tracking-[0.18em] uppercase text-warm-white">
          Before
        </span>

        {/* AFTER (clipped reveal) */}
        <div className="absolute inset-0 z-10 overflow-hidden" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
          {aiImage ? (
            // Real AI-generated render (Phase 2 with image model connected).
            // eslint-disable-next-line @next/next/no-img-element
            <img src={aiImage} alt="Your space, after" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl}
                alt="Your space, after"
                className="absolute inset-0 h-full w-full object-cover"
                style={{ filter: spec.filter }}
                draggable={false}
              />
              {/* Layered light glows */}
              {LIGHT_LAYOUT.map((g, i) => {
                const color = glowColor(spec, i);
                return (
                  <span
                    key={i}
                    className="pointer-events-none absolute"
                    style={{
                      left: `${g.x}%`,
                      top: `${g.y}%`,
                      width: `${g.r / 10}%`,
                      aspectRatio: "1",
                      transform: "translate(-50%, -50%)",
                      background: `radial-gradient(circle, ${color}d9 0%, ${color}66 34%, transparent 70%)`,
                      mixBlendMode: "screen",
                      filter: "blur(1.5px)",
                    }}
                  />
                );
              })}
              {/* Dusk vignette */}
              <span
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse at 50% 42%, transparent 35%, rgba(6,5,3,${spec.vignette}) 100%)`,
                }}
              />
            </>
          )}
          <span className="absolute bottom-3 right-3 z-20 rounded-full bg-gold-soft/90 px-3 py-1 text-[10px] tracking-[0.18em] uppercase text-night">
            After · {spec.label}
          </span>
        </div>

        {/* Generating overlay, shown while gpt-image-1 produces the render */}
        {pending && !aiImage && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-full bg-night/80 backdrop-blur px-4 py-2 text-[10px] tracking-[0.18em] uppercase text-warm-white">
            <span className="flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-soft animate-bounce [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-gold-soft animate-bounce [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-gold-soft animate-bounce" />
            </span>
            Generating photorealistic render
          </div>
        )}

        {/* Divider handle */}
        <div className="pointer-events-none absolute inset-y-0 z-20" style={{ left: `${pos}%` }}>
          <div className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-warm-white/80" />
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-warm-white/80 bg-night/70 backdrop-blur">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
              <path d="m9 6 6 6-6 6" opacity="0" />
              <path d="M8 6 2 12l6 6M16 6l6 6-6 6" />
            </svg>
          </div>
        </div>
      </div>

      {/* Accessible slider + meta */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Reveal the after view"
          className="flex-1 accent-gold-soft"
        />
        <p className="text-[11px] font-light text-warm-dim">
          {pending && !aiImage
            ? "Generating a photorealistic render of your space…"
            : source === "ai"
            ? "AI-rendered preview on your photo · drag to compare"
            : "Live night-lighting preview · drag to compare"}
        </p>
      </div>

      {/* The real THH Living fixtures that create this look, shown shoppable
          directly under the render so the design ties straight to products. */}
      {products.length > 0 && (
        <div className="mt-7 border-t border-hairline pt-6">
          <p className="text-[11px] tracking-[0.2em] uppercase font-semibold text-gold-soft mb-1.5">
            Fixtures in this design
          </p>
          <p className="text-[12px] font-light text-warm-dim mb-5">
            The THH Living products used to create the lighting above, shop each one directly.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((p) => (
              <Link
                key={p.slug}
                href={`/products/${p.slug}`}
                className="group block border border-hairline bg-night-soft overflow-hidden hover:border-gold-soft/60 transition-colors"
              >
                <div className="relative aspect-square bg-night-card overflow-hidden">
                  <Image
                    src={p.image}
                    alt={p.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
                  />
                  <span className="absolute top-2 right-2 rounded-full bg-night/80 backdrop-blur px-2 py-0.5 text-[10px] font-medium text-warm-white">
                    ×{p.quantity}
                  </span>
                </div>
                <div className="p-3">
                  <p className="text-[12px] font-light text-warm-white leading-snug line-clamp-2 group-hover:text-gold-soft transition-colors">
                    {p.name}
                  </p>
                  <p className="text-[11px] text-gold-soft mt-1.5">{formatPrice(p.unitPrice)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
