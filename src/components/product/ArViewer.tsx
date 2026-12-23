"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ArQrCode from "./ArQrCode";

type Status = "loading" | "ready" | "error";

type ModelViewerHandle = HTMLElement & { canActivateAR?: boolean };

/**
 * Full-screen 3D viewer with AR. `model-viewer` hands off to Apple's AR Quick
 * Look on iPhone/iPad and Google's Scene Viewer or WebXR on Android; where the
 * device can't do AR (a desktop) it falls back to a rotatable 3D view and a QR
 * code to open the page on a phone.
 */
export default function ArViewer({
  modelUrl,
  placement,
  poster,
  name,
  productHref,
}: {
  modelUrl: string;
  placement: "floor" | "wall";
  poster: string;
  name: string;
  productHref: string;
}) {
  const viewerRef = useRef<ModelViewerHandle>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [progress, setProgress] = useState(0);
  const [canAr, setCanAr] = useState<boolean | null>(null);
  const [pageUrl, setPageUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let detach = () => {};

    import("@google/model-viewer/dist/model-viewer.min.js").then(() => {
      const el = viewerRef.current;
      if (cancelled || !el) return;

      const onProgress = (e: Event) => {
        const total = (e as CustomEvent<{ totalProgress: number }>).detail?.totalProgress ?? 0;
        setProgress(Math.round(total * 100));
      };
      const onLoad = () => {
        setPageUrl(window.location.href);
        setCanAr(!!el.canActivateAR);
        setStatus("ready");
      };
      const onError = () => setStatus("error");

      el.addEventListener("progress", onProgress);
      el.addEventListener("load", onLoad);
      el.addEventListener("error", onError);
      detach = () => {
        el.removeEventListener("progress", onProgress);
        el.removeEventListener("load", onLoad);
        el.removeEventListener("error", onError);
      };
    });

    return () => {
      cancelled = true;
      detach();
    };
  }, []);

  return (
    <main className="relative flex h-dvh min-h-130 flex-col overflow-hidden bg-night text-warm-white">
      <header className="relative z-10 flex items-center justify-between gap-4 px-4 pb-3 pt-4 sm:px-6">
        <Link
          href={productHref}
          className="flex h-11 items-center gap-2 rounded-full border border-warm-white/20 bg-night/60 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] backdrop-blur-md transition-colors hover:border-warm-white/50"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M19 12H5m6-6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back
        </Link>
        <h1 className="min-w-0 truncate text-right font-serif text-[17px] font-light">{name}</h1>
      </header>

      <div className="relative min-h-0 flex-1">
        <model-viewer
          ref={viewerRef}
          src={modelUrl}
          poster={poster}
          alt={`3D model of ${name}`}
          ar
          ar-modes="webxr scene-viewer quick-look"
          ar-scale="fixed"
          ar-placement={placement}
          camera-controls
          auto-rotate
          shadow-intensity="1"
          shadow-softness="1"
          environment-image="neutral"
          exposure="1.05"
          loading="eager"
          reveal="auto"
          style={{ width: "100%", height: "100%", background: "transparent", "--poster-color": "transparent" } as React.CSSProperties}
        >
          <button
            slot="ar-button"
            type="button"
            className="absolute bottom-6 left-1/2 flex h-14 -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-full bg-warm-white px-8 text-[12px] font-semibold uppercase tracking-[0.18em] text-ink shadow-[0_20px_50px_-10px_rgba(0,0,0,0.7)] transition-colors hover:bg-gold-bright"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 2 3 7v10l9 5 9-5V7z" />
              <path d="m3 7 9 5 9-5M12 12v10" />
            </svg>
            View in your room
          </button>
        </model-viewer>

        {status === "loading" && (
          <div role="status" className="pointer-events-none absolute inset-x-0 bottom-10 flex flex-col items-center gap-3">
            <span className="text-[11px] uppercase tracking-[0.24em] text-warm-white/70">Loading 3D model {progress}%</span>
            <span className="h-px w-40 overflow-hidden bg-warm-white/20">
              <span className="block h-full bg-gold-bright transition-[width] duration-300" style={{ width: `${progress}%` }} />
            </span>
          </div>
        )}

        {status === "error" && (
          <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-8 text-center">
            <p className="font-serif text-[24px] font-light">We couldn&rsquo;t load this 3D model.</p>
            <p className="max-w-xs text-[14px] font-light text-warm-white/70">
              Check your connection and try again, or go back to the product page.
            </p>
            <Link
              href={productHref}
              className="rounded-full bg-warm-white px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink"
            >
              Back to product
            </Link>
          </div>
        )}

        {status === "ready" && canAr === false && pageUrl && (
          <aside className="absolute bottom-6 left-1/2 flex w-[min(92vw,420px)] -translate-x-1/2 items-center gap-5 rounded-3xl border border-warm-white/15 bg-night/80 p-4 backdrop-blur-xl">
            <div className="shrink-0 scale-[0.6] origin-left -mr-14">
              <ArQrCode url={pageUrl} size={150} />
            </div>
            <div className="min-w-0 pl-2">
              <p className="font-serif text-[18px] leading-tight">Open this on your phone for AR</p>
              <p className="mt-1.5 text-[12px] font-light leading-relaxed text-warm-white/65">
                This device can&rsquo;t place objects in a room. Scan the code with an iPhone or Android phone.
              </p>
            </div>
          </aside>
        )}
      </div>

      <p className="relative z-10 px-6 pb-5 pt-3 text-center text-[11px] text-warm-white/45">
        Drag to rotate, pinch to zoom. In AR the product appears at its true size.
      </p>
    </main>
  );
}
