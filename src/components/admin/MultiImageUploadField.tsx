"use client";

import { useRef, useState, useTransition } from "react";
import { uploadAdminFile } from "@/lib/admin-upload-client";
import { MAX_IMAGE_SIZE_LABEL } from "@/lib/upload-limits";

const labelCls = "block text-[11px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2";

type Props = {
  /** Form field name; every uploaded URL is submitted under this same name (formData.getAll(name)). */
  name: string;
  label: string;
  defaultValues?: string[];
  /** Filename prefix for the stored blobs (e.g. "product"). */
  prefix?: string;
  hint?: string;
};

/**
 * Gallery counterpart to <ImageUploadField>. Lets an admin pick several files
 * at once (native multi-select), uploads each in parallel, and keeps every
 * resulting URL in its own hidden input sharing `name`, so the surrounding
 * form submits them all as a single FormData.getAll(name) array.
 */
export default function MultiImageUploadField({
  name,
  label,
  defaultValues = [],
  prefix = "admin",
  hint,
}: Props) {
  const [urls, setUrls] = useState<string[]>(defaultValues);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function onPick(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    const selected = Array.from(files);

    startTransition(async () => {
      const results = await Promise.all(
        selected.map((file) => uploadAdminFile(file, prefix, "image"))
      );

      const failed = results.find((r) => !r.ok) as { ok: false; error: string } | undefined;
      if (failed) setError(failed.error);

      const uploaded = results
        .filter((r): r is { ok: true; url: string } => r.ok)
        .map((r) => r.url);
      if (uploaded.length > 0) setUrls((prev) => [...prev, ...uploaded]);
    });

    // Reset so selecting the same file(s) again fires onChange next time.
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeAt(idx: number) {
    setUrls((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <div>
      <label className={labelCls}>{label}</label>

      {/* One hidden input per image, same name, so the parent form submits an array. */}
      {urls.map((url, idx) => (
        <input key={`${url}-${idx}`} type="hidden" name={name} value={url} />
      ))}

      <div className="flex flex-wrap gap-3">
        {urls.map((url, idx) => (
          <div
            key={`${url}-${idx}`}
            className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => removeAt(idx)}
              aria-label="Remove image"
              className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white text-[12px] leading-none hover:bg-red-600 transition-colors"
            >
              ×
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={pending}
          className="relative h-24 w-24 shrink-0 rounded-xl border border-dashed border-stone-300 bg-stone-50 text-stone-400 hover:border-amber-700 hover:text-amber-700 transition-colors flex flex-col items-center justify-center gap-1 disabled:opacity-60"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="text-[10px] tracking-[0.1em] uppercase font-semibold">
            {pending ? "Uploading…" : "Add images"}
          </span>
        </button>
      </div>

      <p className="text-[12px] text-stone-400 mt-2 leading-relaxed">
        {hint ?? `Select multiple JPG, PNG or WEBP files at once, up to ${MAX_IMAGE_SIZE_LABEL} each.`}
      </p>
      {error && <p className="text-[12px] text-red-600 mt-1.5">{error}</p>}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => onPick(e.target.files)}
      />
    </div>
  );
}
