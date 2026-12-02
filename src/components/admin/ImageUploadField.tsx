"use client";

import { useRef, useState, useTransition } from "react";
import { uploadAdminFile } from "@/lib/admin-upload-client";
import { MAX_IMAGE_SIZE_LABEL } from "@/lib/upload-limits";

const labelCls = "block text-[11px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2";

type Props = {
  /** Form field name, the resolved image URL is submitted under this name. */
  name: string;
  label: string;
  defaultValue?: string | null;
  required?: boolean;
  /** Filename prefix for the stored blob (e.g. "employee", "product", "banner"). */
  prefix?: string;
  hint?: string;
  /** Notified whenever the URL changes, for parents that render a live preview. */
  onChange?: (url: string) => void;
};

/**
 * Drop-in replacement for the old "paste an image URL" text inputs across the
 * admin. Uploads the chosen file immediately, previews it, and keeps the
 * resulting URL in a hidden input so the surrounding form (and its server
 * action) stays unchanged.
 */
export default function ImageUploadField({
  name,
  label,
  defaultValue,
  required,
  prefix = "admin",
  hint,
  onChange,
}: Props) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function update(next: string) {
    setUrl(next);
    onChange?.(next);
  }

  function onPick(file: File | undefined) {
    if (!file) return;
    setError(null);
    startTransition(async () => {
      const res = await uploadAdminFile(file, prefix, "image");
      if (res.ok) update(res.url);
      else setError(res.error);
    });
  }

  return (
    <div>
      <label className={labelCls}>
        {label} {required && <span className="text-amber-700">*</span>}
      </label>

      {/* Hidden field the parent form submits, exactly like the old URL input.
          No `required` here, a hidden required control isn't focusable and would
          block submit silently; the server action validates required images. */}
      <input type="hidden" name={name} value={url} />

      <div className="flex items-start gap-4">
        {/* Preview / dropzone */}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={pending}
          className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-dashed border-stone-300 bg-stone-50 text-stone-400 hover:border-amber-700 hover:text-amber-700 transition-colors flex items-center justify-center disabled:opacity-60"
          aria-label={url ? "Replace image" : "Upload image"}
        >
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-3.6-3.6a2 2 0 0 0-2.8 0L6 20" />
            </svg>
          )}
          {pending && (
            <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-[11px] font-semibold text-stone-600">
              Uploading…
            </span>
          )}
        </button>

        <div className="flex-1 pt-1">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={pending}
              className="text-[12px] tracking-[0.14em] uppercase font-semibold text-amber-700 hover:text-stone-900 transition-colors disabled:opacity-60"
            >
              {url ? "Replace" : "Upload image"}
            </button>
            {url && (
              <button
                type="button"
                onClick={() => update("")}
                className="text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-400 hover:text-red-600 transition-colors"
              >
                Remove
              </button>
            )}
          </div>
          <p className="text-[12px] text-stone-400 mt-2 leading-relaxed">
            {hint ?? `JPG, PNG, WEBP or HEIC, up to ${MAX_IMAGE_SIZE_LABEL}.`}
          </p>
          {error && <p className="text-[12px] text-red-600 mt-1.5">{error}</p>}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          // Clear so re-picking the same file still fires a change event.
          e.target.value = "";
        }}
      />
    </div>
  );
}
