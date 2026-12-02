"use client";

import { useState, useRef, useTransition } from "react";
import Image from "next/image";
import { submitReview } from "@/actions/reviews";
import {
  RATING_LABELS,
  MAX_REVIEW_IMAGES,
  MAX_REVIEW_BODY,
  MIN_REVIEW_BODY,
} from "@/lib/reviews";

type ReviewFormProps = {
  productId: string;
  productName: string;
  productImage?: string | null;
  onDone?: () => void;
  compact?: boolean;
};

type LocalImage = { file: File; preview: string };

export default function ReviewForm({
  productId,
  productName,
  productImage,
  onDone,
  compact,
}: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [images, setImages] = useState<LocalImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const shown = hover || rating;

  function onPickFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list).slice(0, MAX_REVIEW_IMAGES - images.length);
    const mapped = incoming.map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setImages((prev) => [...prev, ...mapped].slice(0, MAX_REVIEW_IMAGES));
  }

  function removeImage(idx: number) {
    setImages((prev) => {
      URL.revokeObjectURL(prev[idx].preview);
      return prev.filter((_, i) => i !== idx);
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (rating < 1) {
      setError("Please select a star rating.");
      return;
    }
    if (body.trim().length < MIN_REVIEW_BODY) {
      setError(`Please write at least ${MIN_REVIEW_BODY} characters.`);
      return;
    }

    const fd = new FormData();
    fd.set("productId", productId);
    fd.set("rating", String(rating));
    fd.set("title", title);
    fd.set("body", body);
    images.forEach((img) => fd.append("images", img.file));

    startTransition(async () => {
      const res = await submitReview(fd);
      if (res.ok) {
        setSuccess(true);
        images.forEach((img) => URL.revokeObjectURL(img.preview));
        setImages([]);
        onDone?.();
      } else {
        setError(res.error);
      }
    });
  }

  if (success) {
    return (
      <div className="text-center py-8">
        <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
        </div>
        <p className="font-serif text-xl text-ink mb-1">Thank you for your review!</p>
        <p className="text-[14px] text-ink-muted">Your feedback helps other customers shop with confidence.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!compact && (
        <div className="flex items-center gap-3 pb-4 border-b border-line-light">
          {productImage && (
            <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-ivory-soft">
              <Image src={productImage} alt={productName} fill className="object-cover" sizes="48px" />
            </span>
          )}
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.2em] uppercase text-ink-muted">Reviewing</p>
            <p className="text-[15px] font-medium text-ink truncate">{productName}</p>
          </div>
        </div>
      )}

      {/* Star picker */}
      <div>
        <label className="block text-[12px] tracking-[0.14em] uppercase font-semibold text-ink-muted mb-2">
          Overall rating
        </label>
        <div className="flex items-center gap-2">
          <div className="flex" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                className="p-0.5 transition-transform hover:scale-110"
              >
                <svg width="30" height="30" viewBox="0 0 24 24" fill={n <= shown ? "#b45309" : "none"} stroke="#b45309" strokeWidth="1.2" strokeLinejoin="round">
                  <path d="M12 2.5l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.3l-5.8 3.05 1.1-6.46-4.69-4.58 6.49-.94L12 2.5z" />
                </svg>
              </button>
            ))}
          </div>
          {shown > 0 && (
            <span className="text-[13px] font-medium text-gold-ink">{RATING_LABELS[shown]}</span>
          )}
        </div>
      </div>

      {/* Title */}
      <div>
        <label htmlFor="review-title" className="block text-[12px] tracking-[0.14em] uppercase font-semibold text-ink-muted mb-2">
          Title <span className="text-ink-dim normal-case tracking-normal font-normal">(optional)</span>
        </label>
        <input
          id="review-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          placeholder="Sum up your experience"
          className="w-full rounded-lg border border-line-light bg-white px-4 py-3 text-[14px] text-ink outline-none focus:border-gold-ink transition-colors"
        />
      </div>

      {/* Body */}
      <div>
        <label htmlFor="review-body" className="block text-[12px] tracking-[0.14em] uppercase font-semibold text-ink-muted mb-2">
          Your review
        </label>
        <textarea
          id="review-body"
          value={body}
          onChange={(e) => setBody(e.target.value.slice(0, MAX_REVIEW_BODY))}
          rows={4}
          placeholder="What did you like or dislike? How is the quality and finish?"
          className="w-full rounded-lg border border-line-light bg-white px-4 py-3 text-[14px] text-ink outline-none focus:border-gold-ink transition-colors resize-none"
        />
        <p className="mt-1 text-right text-[11px] text-ink-dim">{body.length}/{MAX_REVIEW_BODY}</p>
      </div>

      {/* Photos */}
      <div>
        <label className="block text-[12px] tracking-[0.14em] uppercase font-semibold text-ink-muted mb-2">
          Add photos <span className="text-ink-dim normal-case tracking-normal font-normal">(optional, up to {MAX_REVIEW_IMAGES})</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {images.map((img, idx) => (
            <span key={img.preview} className="relative h-16 w-16 overflow-hidden rounded-lg border border-line-light group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.preview} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removeImage(idx)}
                className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-ink/70 text-white text-[12px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Remove photo"
              >
                ×
              </button>
            </span>
          ))}
          {images.length < MAX_REVIEW_IMAGES && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-16 w-16 rounded-lg border border-dashed border-line-light text-ink-dim hover:border-gold-ink hover:text-gold-ink transition-colors flex items-center justify-center"
              aria-label="Add photo"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => onPickFiles(e.target.files)}
        />
      </div>

      {error && <p className="text-[13px] text-red-600">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center bg-ink text-ivory text-[11px] tracking-[0.22em] uppercase font-semibold px-8 py-3.5 rounded-lg hover:bg-gold-ink transition-colors disabled:opacity-60"
        >
          {pending ? "Submitting…" : "Submit Review"}
        </button>
        {onDone && (
          <button
            type="button"
            onClick={onDone}
            className="text-[12px] tracking-[0.16em] uppercase font-medium text-ink-muted hover:text-ink transition-colors"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
