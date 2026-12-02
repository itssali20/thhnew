"use client";

import { useState, useTransition } from "react";
import { toggleLike } from "@/actions/design";

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  );
}

export function LikeButton({
  projectId,
  initialLikes,
  initiallyLiked,
  variant = "dark",
}: {
  projectId: string;
  initialLikes: number;
  initiallyLiked: boolean;
  variant?: "dark" | "light";
}) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(initiallyLiked);
  const [pending, startTransition] = useTransition();

  function handle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (pending) return;
    // optimistic
    setLiked((l) => !l);
    setLikes((n) => n + (liked ? -1 : 1));
    startTransition(async () => {
      const res = await toggleLike(projectId);
      setLiked(res.liked);
      setLikes(res.likes);
    });
  }

  const base =
    variant === "light"
      ? liked
        ? "text-rose-600 border-rose-200 bg-rose-50"
        : "text-stone-500 border-stone-200 hover:border-stone-400"
      : liked
        ? "text-rose-400 border-rose-400/40 bg-rose-400/10"
        : "text-warm-muted border-hairline hover:border-warm-dim hover:text-warm-white";

  return (
    <button
      type="button"
      onClick={handle}
      aria-pressed={liked}
      aria-label={liked ? "Unlike design" : "Like design"}
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-light tabular-nums transition-colors ${base}`}
    >
      <HeartIcon filled={liked} />
      {likes}
    </button>
  );
}

const iconCls =
  "flex h-9 w-9 items-center justify-center rounded-full border border-hairline text-warm-muted transition-colors hover:border-gold-soft hover:text-gold-soft";

export function ShareRow({
  path,
  title,
  variant = "dark",
}: {
  path: string;
  title: string;
  variant?: "dark" | "light";
}) {
  const [copied, setCopied] = useState(false);

  const url = () =>
    typeof window !== "undefined" ? `${window.location.origin}${path}` : path;

  function open(href: string) {
    window.open(href, "_blank", "noopener,noreferrer,width=640,height=640");
  }

  function pinterest() {
    open(`https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url())}&description=${encodeURIComponent(title)}`);
  }
  function facebook() {
    open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`);
  }
  async function instagram() {
    // Instagram has no web share intent, copy the link so the user can paste it.
    await copy();
    open("https://www.instagram.com/");
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  }

  const cls =
    variant === "light"
      ? "flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 text-stone-500 transition-colors hover:border-amber-600 hover:text-amber-700"
      : iconCls;

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={pinterest} aria-label="Share on Pinterest" className={cls}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.5 2 3.7 5.7 3.7 9.05c0 2.02.76 3.82 2.4 4.5.27.1.5 0 .58-.3l.24-.94c.08-.3.05-.4-.17-.66-.48-.57-.78-1.3-.78-2.34 0-3.02 2.26-5.72 5.88-5.72 3.2 0 4.97 1.96 4.97 4.58 0 3.45-1.53 6.36-3.8 6.36-1.25 0-2.19-1.04-1.89-2.31.36-1.52 1.06-3.16 1.06-4.26 0-.98-.53-1.8-1.62-1.8-1.28 0-2.32 1.33-2.32 3.1 0 1.13.39 1.9.39 1.9l-1.55 6.56c-.46 1.95-.07 4.34-.04 4.58.02.14.2.18.28.07.12-.15 1.62-2 2.13-3.85.14-.52.83-3.24.83-3.24.41.78 1.6 1.47 2.87 1.47 3.78 0 6.34-3.44 6.34-8.05C20.3 5.4 17.36 2 12.04 2z" /></svg>
      </button>
      <button type="button" onClick={facebook} aria-label="Share on Facebook" className={cls}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" /></svg>
      </button>
      <button type="button" onClick={instagram} aria-label="Share on Instagram" className={cls}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
      </button>
      <button type="button" onClick={copy} aria-label="Copy link" className={cls}>
        {copied ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
        )}
      </button>
    </div>
  );
}
