"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

type Promo = { id: string; title: string; description: string; badge: string };

const SEEN_KEY = "thh_thursday_seen";
/** Shows 5–10s after the page has settled, never sooner. */
const MIN_DELAY_MS = 5000;
const MAX_DELAY_MS = 10000;

function LanternIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 2h6l-1 3H10L9 2Z" />
      <path d="M7 5h10l1.5 5.5a5.5 5.5 0 0 1-11 0L7 5Z" />
      <path d="M12 11v7" />
      <path d="M8.5 21h7" />
      <path d="M10 18h4l.6 3H9.4l.6-3Z" />
    </svg>
  );
}

/**
 * The THH Thursday popup. Appears 5–10s after landing (never instantly, so it
 * reads as a considered offer rather than an interruption), any day the
 * promotion is active (matching <ThursdayBanner>), once per day per visitor.
 * Add `?thh_preview=thursday` to any URL to force it open immediately,
 * bypassing both the delay and the once-per-day dismissal, for testing.
 */
export default function ThursdayPromoPopupClient({ promo }: { promo: Promo }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const skip =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/employee-invite");

  useEffect(() => {
    if (skip) return;

    const preview = new URLSearchParams(window.location.search).get("thh_preview") === "thursday";

    const todayKey = `${promo.id}:${new Date().toISOString().slice(0, 10)}`;
    if (!preview) {
      try {
        if (localStorage.getItem(SEEN_KEY) === todayKey) return;
        localStorage.setItem(SEEN_KEY, todayKey);
      } catch {
        /* private mode, just show it */
      }
    }

    const delay = preview ? 0 : MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS);
    const timer = setTimeout(() => setOpen(true), delay);
    return () => clearTimeout(timer);
  }, [promo.id, skip]);

  if (!open || skip) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-night/75 backdrop-blur-md flex items-center justify-center p-5 animate-fade-in"
      onClick={() => setOpen(false)}
    >
      <div
        className="animate-popup-in relative w-full max-w-md overflow-hidden rounded-3xl border border-gold-soft/20 bg-gradient-to-b from-night-soft to-night text-ivory shadow-[0_40px_100px_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient gold glow */}
        <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-gold-soft/25 blur-[90px] animate-glow" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-gold-soft/15 blur-[90px] animate-glow" style={{ animationDelay: "1.5s" }} />
        {/* Fine gold border sheen along the top edge */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-soft/70 to-transparent" />

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-ivory/60 transition-colors hover:bg-ivory/10 hover:text-ivory text-2xl leading-none"
          aria-label="Close"
        >
          ×
        </button>

        <div className="relative px-8 pb-10 pt-11 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold-soft/40 bg-gold-soft/10 text-gold-soft animate-glow">
            <LanternIcon />
          </div>

          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.4em] text-gold-soft">
            ✦ THH Thursday ✦
          </p>

          <span className="inline-block rounded-full border border-gold-soft/40 bg-gold-soft/10 px-5 py-2 text-[13px] font-bold uppercase tracking-[0.18em] text-gold-soft">
            {promo.badge}
          </span>

          <h2 className="mt-6 font-serif text-3xl font-light leading-tight text-ivory">
            {promo.title}
          </h2>

          <p className="mx-auto mt-4 max-w-xs text-[14px] leading-relaxed text-ivory/70">
            {promo.description}
          </p>

          <p className="mt-3 text-[10px] font-medium uppercase tracking-[0.22em] text-gold-soft/70">
            Today only, while supplies last
          </p>

          <Link
            href="/collections"
            onClick={() => setOpen(false)}
            className="mt-8 inline-block w-full bg-gold-soft px-9 py-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-night transition-colors hover:bg-ivory"
          >
            Shop the Offer →
          </Link>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-4 block w-full text-[11px] font-light uppercase tracking-[0.18em] text-ivory/45 transition-colors hover:text-ivory"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}
