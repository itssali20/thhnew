"use client";

import { useState } from "react";
import Image from "next/image";
import Stars from "./Stars";
import type { PublicReview } from "@/lib/reviews";

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export default function ReviewList({ reviews }: { reviews: PublicReview[] }) {
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? reviews : reviews.slice(0, 6);

  return (
    <div className="space-y-6">
      {shown.map((r) => (
        <article key={r.id} className="border-b border-line-light pb-6 last:border-0">
          <div className="flex items-start justify-between gap-4 mb-2">
            <div>
              <div className="flex items-center gap-2.5">
                <Stars rating={r.rating} size={15} />
                {r.title && <span className="text-[14px] font-semibold text-ink">{r.title}</span>}
              </div>
              <p className="mt-1.5 text-[12.5px] text-ink-muted">
                <span className="font-medium text-ink">{r.authorName}</span>
                {r.city && <span> · {r.city}</span>}
                {r.verified && (
                  <span className="ml-2 inline-flex items-center gap-1 text-emerald-700">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                    Verified Buyer
                  </span>
                )}
              </p>
            </div>
            <span className="shrink-0 text-[12px] text-ink-dim">{fmtDate(r.createdAt)}</span>
          </div>

          <p className="text-[14.5px] text-ink leading-[1.7] whitespace-pre-line">{r.body}</p>

          {r.images.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {r.images.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setLightbox(url)}
                  className="relative h-20 w-20 overflow-hidden rounded-lg border border-line-light hover:opacity-90 transition-opacity"
                >
                  <Image src={url} alt="Customer photo" fill className="object-cover" sizes="80px" />
                </button>
              ))}
            </div>
          )}
        </article>
      ))}

      {reviews.length > 6 && !expanded && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="text-[12px] tracking-[0.18em] uppercase font-semibold text-gold-ink hover:text-ink transition-colors"
        >
          Show all {reviews.length} reviews →
        </button>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-[100] bg-ink/80 backdrop-blur-sm flex items-center justify-center p-6"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-h-[85vh] max-w-[85vw]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightbox} alt="Customer photo" className="max-h-[85vh] max-w-[85vw] rounded-lg object-contain" />
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute -top-3 -right-3 h-9 w-9 rounded-full bg-white text-ink flex items-center justify-center shadow-lg"
              aria-label="Close"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
