"use client";

import { useState } from "react";
import Image from "next/image";
import Product3DViewer from "./Product3DViewer";
import ProductLightbox from "./ProductLightbox";

interface Props {
  mainImage: string;
  gallery: string[];
  /** Optional product video, shown as an extra tile that plays inline. */
  video?: string;
  /** Optional interactive view, opened only from the "View in 3D" button. */
  viewer3D?: { image: string; glow: string };
  productName: string;
  /** "Open Box" / "Last Call", shown as a corner badge over the main image. */
  offerBadge?: "Open Box" | "Last Call";
  /** A photo that takes over the main view (the selected finish's), until a thumbnail is picked. */
  featuredImage?: string;
  /** Called when the shopper picks a thumbnail. */
  onSelect?: () => void;
}

type Media = { type: "image" | "video"; src: string; label: string };

function PlayIcon() {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span className="flex size-7 items-center justify-center rounded-full bg-night/70 text-warm-white">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>
    </span>
  );
}

function ZoomIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.35-4.35M11 8v6M8 11h6" />
    </svg>
  );
}

function CubeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 2 3 7v10l9 5 9-5V7z" />
      <path d="m3 7 9 5 9-5M12 22V12" />
    </svg>
  );
}

/** Product photos, video and the optional 3D view, with a thumbnail rail and a full-screen lightbox. */
export default function ProductGallery({
  mainImage,
  gallery,
  video,
  viewer3D,
  productName,
  offerBadge,
  featuredImage,
  onSelect,
}: Props) {
  const media: Media[] = [
    ...[mainImage, ...gallery].filter(Boolean).map((src, i): Media => ({ type: "image", src, label: i === 0 ? "Overview" : `View ${i}` })),
    ...(video ? [{ type: "video" as const, src: video, label: "Video" }] : []),
  ];
  const [selected, setSelected] = useState(0);
  const [show3D, setShow3D] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const current = media[selected] ?? media[0];
  const shown: Media = featuredImage ? { type: "image", src: featuredImage, label: productName } : current;

  function select(i: number) {
    setSelected(i);
    setShow3D(false);
    onSelect?.();
  }

  return (
    <div>
      <div
        className={`group relative aspect-square overflow-hidden rounded-3xl bg-white ring-1 ring-ink/6 ${!show3D ? "cursor-zoom-in" : ""}`}
        onClick={() => !show3D && setLightboxOpen(true)}
      >
        {offerBadge && (
          <span
            className={`absolute left-4 top-4 z-10 rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${
              offerBadge === "Last Call" ? "bg-rose-900 text-rose-50" : "bg-ink text-warm-white"
            }`}
          >
            {offerBadge}
          </span>
        )}

        {show3D && viewer3D ? (
          <Product3DViewer
            key={viewer3D.image}
            src={viewer3D.image}
            glow={viewer3D.glow}
            alt={productName}
            className="absolute inset-0 h-full w-full"
          />
        ) : shown.type === "video" ? (
          <video key={shown.src} src={shown.src} controls playsInline className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <Image
            key={shown.src}
            src={shown.src}
            alt={productName}
            fill
            priority
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="animate-fade-in object-contain"
          />
        )}

        {viewer3D && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShow3D((v) => !v);
            }}
            className="absolute bottom-5 left-1/2 z-20 inline-flex h-12 -translate-x-1/2 items-center gap-2.5 rounded-full bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-warm-white shadow-[0_16px_40px_-16px_rgba(0,0,0,0.6)] transition-colors duration-300 hover:bg-gold-ink"
          >
            <CubeIcon />
            {show3D ? "Back to photos" : "View in 3D"}
          </button>
        )}

        {!show3D && (
          <span className="pointer-events-none absolute right-4 top-4 z-10 flex size-10 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 ring-1 ring-ink/10 transition-opacity duration-200 group-hover:opacity-100">
            <ZoomIcon />
          </span>
        )}
      </div>

      {media.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {media.map((m, i) => {
            const active = !show3D && !featuredImage && selected === i;
            return (
              <button
                key={`${m.src}-${i}`}
                type="button"
                onClick={() => select(i)}
                aria-label={`Show ${m.label}`}
                aria-current={active}
                className={`relative size-18 shrink-0 overflow-hidden rounded-2xl bg-white transition-all duration-300 sm:size-20 ${
                  active ? "ring-2 ring-ink" : "opacity-70 ring-1 ring-ink/8 hover:opacity-100"
                }`}
              >
                {m.type === "video" ? (
                  <>
                    <video src={m.src} preload="metadata" muted playsInline className="absolute inset-0 h-full w-full object-cover" />
                    <PlayIcon />
                  </>
                ) : (
                  <Image src={m.src} alt="" fill sizes="80px" className="object-contain" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {lightboxOpen && (
        <ProductLightbox
          media={media}
          index={selected}
          productName={productName}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={select}
        />
      )}
    </div>
  );
}
