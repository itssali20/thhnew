"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ArQrCode from "./ArQrCode";

function isMobileDevice(): boolean {
  const ua = navigator.userAgent;
  return /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

function CubeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 2 3 7v10l9 5 9-5V7z" />
      <path d="m3 7 9 5 9-5M12 12v10" />
    </svg>
  );
}

const STEPS = [
  "Open your phone's camera and point it at the code.",
  "Tap the link that appears.",
  "Tap “View in your room” and point your phone at the floor or wall.",
];

/**
 * "View in AR" for a product page. On a phone it goes straight to the AR page;
 * on a desktop it opens a dialog with a QR code that hands the same page to the
 * visitor's phone.
 */
export default function ViewInArButton({ slug, name }: { slug: string; name: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  function open() {
    const path = `/ar/${slug}`;
    if (isMobileDevice()) {
      router.push(path);
      return;
    }
    setLink(`${window.location.origin}${path}`);
    dialogRef.current?.showModal();
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="flex h-12 w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-full text-[11px] font-semibold uppercase tracking-[0.16em] text-ink ring-1 ring-ink/20 transition-colors duration-300 hover:bg-ink hover:text-warm-white hover:ring-ink"
      >
        <CubeIcon />
        View in AR
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={`ar-dialog-${slug}`}
        onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
        className="m-auto w-[min(92vw,440px)] rounded-3xl bg-ivory p-0 text-ink shadow-[0_40px_100px_-30px_rgba(0,0,0,0.6)] backdrop:bg-night/70 backdrop:backdrop-blur-sm"
      >
        <div className="relative px-7 pb-8 pt-9 text-center sm:px-9">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
            className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>

          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-ink">Augmented reality</p>
          <h2 id={`ar-dialog-${slug}`} className="mt-3 font-serif text-[26px] font-light leading-tight">
            See {name} in your room
          </h2>
          <p className="mx-auto mt-3 max-w-xs text-[14px] font-light leading-relaxed text-ink-muted">
            Scan this code with your phone to place the product in your own space, at true size.
          </p>

          <div className="mt-7 flex justify-center">{link && <ArQrCode url={link} />}</div>

          <ol className="mx-auto mt-7 max-w-xs space-y-2.5 text-left text-[13px] text-ink-muted">
            {STEPS.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-warm-white">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={copy}
            className="mt-7 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted underline-offset-4 transition-colors hover:text-gold-ink hover:underline"
          >
            {copied ? "Link copied" : "Or copy the link"}
          </button>
        </div>
      </dialog>
    </>
  );
}
