"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

export type LightboxMedia = { type: "image" | "video"; src: string };

interface Props {
  media: LightboxMedia[];
  index: number;
  productName: string;
  onClose: () => void;
  onIndexChange: (i: number) => void;
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={direction === "left" ? "rotate-180" : ""}
      aria-hidden="true"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/**
 * Full-screen "click to enlarge" viewer for the product gallery, the store
 * expectation of seeing a photo at true size, not just cycling thumbnails.
 * Shared between ProductGallery (simple products) and ProductConfigurator
 * (variant products) so both get identical zoom behavior.
 */
export default function ProductLightbox({ media, index, productName, onClose, onIndexChange }: Props) {
  const current = media[index];
  const hasMultiple = media.length > 1;
  // Portals straight to <body>, escaping the page's own animated wrappers
  // (e.g. animate-fade-in), which otherwise trap this in a local stacking
  // context and render it underneath the fixed header despite z-130. Safe to
  // call unconditionally: this component only ever mounts client-side, from
  // a click handler after hydration, never during SSR.

  function goPrev() {
    onIndexChange((index - 1 + media.length) % media.length);
  }
  function goNext() {
    onIndexChange((index + 1) % media.length);
  }

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasMultiple) goPrev();
      if (e.key === "ArrowRight" && hasMultiple) goNext();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, hasMultiple]);

  if (!current) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-130 bg-night/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${productName}, enlarged photo`}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 sm:right-6 sm:top-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-night-card/80 text-warm-white hover:bg-night-card transition-colors"
        aria-label="Close"
      >
        <CloseIcon />
      </button>

      {hasMultiple && (
        <span className="absolute left-1/2 top-4 sm:top-6 -translate-x-1/2 text-[11px] tracking-[0.24em] uppercase font-light text-warm-dim">
          {index + 1} / {media.length}
        </span>
      )}

      {hasMultiple && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goPrev();
          }}
          className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-night-card/80 text-warm-white hover:bg-night-card transition-colors"
          aria-label="Previous photo"
        >
          <ChevronIcon direction="left" />
        </button>
      )}

      <div
        className="relative w-full h-full max-w-6xl max-h-[85vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {current.type === "video" ? (
          <video
            key={current.src}
            src={current.src}
            controls
            playsInline
            className="max-h-[85vh] max-w-full rounded-sm"
          />
        ) : (
          <div className="relative w-full h-full">
            <Image
              src={current.src}
              alt={`${productName}, enlarged view ${index + 1}`}
              fill
              className="object-contain"
              sizes="100vw"
              priority
            />
          </div>
        )}
      </div>

      {hasMultiple && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goNext();
          }}
          className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-night-card/80 text-warm-white hover:bg-night-card transition-colors"
          aria-label="Next photo"
        >
          <ChevronIcon direction="right" />
        </button>
      )}
    </div>,
    document.body
  );
}
