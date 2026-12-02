"use client";

import { useState } from "react";
import Image from "next/image";
import Product3DViewer from "./Product3DViewer";
import ProductLightbox from "./ProductLightbox";

interface Props {
  mainImage: string;
  gallery: string[];
  /** Optional product video, shown as an extra gallery tile, plays inline when selected. */
  video?: string;
  /** Optional interactive WebGL view, hidden behind a "View in 3D" button, not shown by default. */
  viewer3D?: { image: string; glow: string };
  productName: string;
  /** "Open Box" / "Last Call", shown as a corner badge over the main image. */
  offerBadge?: "Open Box" | "Last Call";
}

type Media = { type: "image" | "video"; src: string };

function PlayIcon() {
  return (
    <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-night/70 text-warm-white">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>
    </span>
  );
}

function ZoomIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.35-4.35" />
      <path d="M11 8v6M8 11h6" />
    </svg>
  );
}

function CubeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2 3 7v10l9 5 9-5V7z" />
      <path d="m3 7 9 5 9-5M12 22V12" />
    </svg>
  );
}

export default function ProductGallery({ mainImage, gallery, video, viewer3D, productName, offerBadge }: Props) {
  // Photos/video only, the 3D view is opt-in via the button below, never the
  // default that loads when the page opens.
  const allMedia: Media[] = [
    ...[mainImage, ...gallery].filter(Boolean).map((src): Media => ({ type: "image", src })),
    ...(video ? [{ type: "video" as const, src: video }] : []),
  ];
  const [selected, setSelected] = useState(0);
  const [show3D, setShow3D] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const current = allMedia[selected];

  function selectThumbnail(i: number) {
    setSelected(i);
    setShow3D(false);
  }

  return (
    <div className="flex flex-col sm:flex-row gap-3 sm:h-full">
      {/* Main large media */}
      <div
        className={`group relative w-full sm:flex-1 aspect-[4/5] overflow-hidden bg-night-card ${!show3D ? "cursor-zoom-in" : ""}`}
        onClick={() => !show3D && setLightboxOpen(true)}
      >
        {offerBadge && (
          <span
            className={`absolute top-3 left-3 z-10 text-[11px] tracking-[0.2em] uppercase font-semibold px-3 py-1.5 ${
              offerBadge === "Last Call" ? "bg-rose-900 text-rose-50" : "bg-gold-ink text-ivory"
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
        ) : current.type === "video" ? (
          <video
            key={current.src}
            src={current.src}
            controls
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <Image
            src={current.src}
            alt={productName}
            fill
            className="object-cover transition-opacity duration-300"
            priority
            sizes="(max-width: 1024px) 100vw, 40vw"
          />
        )}

        {/* View in 3D, the only way the interactive viewer appears. Centered
            and solid-filled (not a tucked-away corner chip) so it's the most
            visible thing on the image besides the product itself. */}
        {viewer3D && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShow3D((v) => !v);
            }}
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2.5 bg-gold-ink text-ivory px-6 py-3.5 text-[12px] tracking-[0.22em] uppercase font-semibold shadow-[0_10px_30px_rgba(0,0,0,0.4)] border border-gold-ink hover:bg-night hover:text-gold-soft hover:border-gold-soft transition-colors duration-300"
          >
            <CubeIcon />
            {show3D ? "Back to Photos" : "View in 3D"}
          </button>
        )}

        {/* Zoom affordance, only over photos/video, not the 3D viewer */}
        {!show3D && (
          <span className="pointer-events-none absolute bottom-4 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-night/70 text-warm-white opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <ZoomIcon />
          </span>
        )}
      </div>

      {/* Thumbnail strip, horizontal scroll row on mobile, vertical rail on sm+ so the
          main image never gets squeezed by a fixed-width rail on narrow phones. */}
      <div className="flex flex-row sm:flex-col gap-2 overflow-x-auto sm:overflow-y-auto sm:max-h-full shrink-0 sm:w-[88px]">
        {allMedia.map((media, i) => (
          <button
            key={`${media.src}-${i}`}
            onClick={() => selectThumbnail(i)}
            className={`relative w-16 h-16 sm:w-full sm:h-auto aspect-square overflow-hidden bg-night-card shrink-0 transition-all duration-200 ${
              !show3D && selected === i
                ? "ring-1 ring-gold-soft ring-offset-2 ring-offset-night opacity-100"
                : "opacity-55 hover:opacity-80"
            }`}
          >
            {media.type === "video" ? (
              <>
                <video src={media.src} preload="metadata" muted playsInline className="absolute inset-0 h-full w-full object-cover" />
                <PlayIcon />
              </>
            ) : (
              <Image
                src={media.src}
                alt={`${productName} view ${i + 1}`}
                fill
                className="object-cover"
                sizes="(max-width: 640px) 64px, 88px"
              />
            )}
          </button>
        ))}
      </div>

      {lightboxOpen && (
        <ProductLightbox
          media={allMedia}
          index={selected}
          productName={productName}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={setSelected}
        />
      )}
    </div>
  );
}
