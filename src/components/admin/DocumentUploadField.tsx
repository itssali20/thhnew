"use client";

import { useRef, useState, useTransition } from "react";
import { upload } from "@vercel/blob/client";
import { uploadAdminDocument, uploadAdminModel } from "@/actions/admin-upload";
import {
  MAX_DOCUMENT_SIZE,
  MAX_DOCUMENT_SIZE_LABEL,
  MAX_MODEL_SIZE,
  MAX_MODEL_SIZE_LABEL,
  isAcceptedDocumentName,
  isAcceptedModelName,
} from "@/lib/upload-limits";

type Kind = "document" | "model";

const KINDS = {
  document: {
    accepts: isAcceptedDocumentName,
    rejection: "Use a PDF or Word document.",
    maxSize: MAX_DOCUMENT_SIZE,
    maxLabel: MAX_DOCUMENT_SIZE_LABEL,
    hint: `PDF or Word document, up to ${MAX_DOCUMENT_SIZE_LABEL}.`,
    accept:
      ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    empty: "No document uploaded.",
    noun: "document",
    save: uploadAdminDocument,
  },
  model: {
    accepts: isAcceptedModelName,
    rejection: "Use a .glb 3D model file.",
    maxSize: MAX_MODEL_SIZE,
    maxLabel: MAX_MODEL_SIZE_LABEL,
    hint: `.glb file at real-world size, up to ${MAX_MODEL_SIZE_LABEL}.`,
    accept: ".glb,model/gltf-binary",
    empty: "No model uploaded.",
    noun: "model",
    save: uploadAdminModel,
  },
} as const;

const labelCls = "block text-[11px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2";

function DocIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M9 15l2 2 4-4" />
    </svg>
  );
}

function fileNameFromUrl(url: string): string {
  try {
    return decodeURIComponent(url.split("/").pop() ?? url);
  } catch {
    return url;
  }
}

type Props = {
  /** Form field name, the resolved document URL is submitted under this name. */
  name: string;
  label: string;
  defaultValue?: string | null;
  prefix?: string;
  hint?: string;
  /** "model" turns the field into a .glb uploader for the product's AR view. */
  kind?: Kind;
};

/**
 * Drop-in replacement for the old "paste a document URL" text inputs
 * (Installation PDF, User Manual, Wiring Diagram, Smart App Setup Guide),
 * also used for the product's AR model with `kind="model"`.
 * Uploads the chosen file immediately and keeps the resulting URL in a
 * hidden input so the surrounding form (and its server action) stays
 * unchanged, same pattern as <ImageUploadField>.
 */
export default function DocumentUploadField({
  name,
  label,
  defaultValue,
  prefix = "admin",
  hint,
  kind = "document",
}: Props) {
  const cfg = KINDS[kind];
  const [url, setUrl] = useState(defaultValue ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function onPick(file: File | undefined) {
    if (!file) return;
    setError(null);

    // Fail fast in the browser rather than after a long upload.
    if (!cfg.accepts(file.name, file.type)) {
      setError(cfg.rejection);
      return;
    }
    if (file.size > cfg.maxSize) {
      setError(`File exceeds the ${cfg.maxLabel} limit.`);
      return;
    }

    startTransition(async () => {
      try {
        // Straight from the browser to Blob storage. A Server Action would cap
        // the body at 4.5 MB on Vercel and reject a large manual with a 413,
        // whatever bodySizeLimit says, so the file must not go through one.
        const blob = await upload(`${prefix}-${file.name}`, file, {
          access: "public",
          handleUploadUrl: "/api/admin/blob-upload",
          clientPayload: kind,
        });
        setUrl(blob.url);
      } catch (err) {
        // Local dev has no Blob token, fall back to the Server Action, which
        // writes into public/uploads (small files only, but dev files are).
        const fd = new FormData();
        fd.set("file", file);
        fd.set("prefix", prefix);
        const res = await cfg.save(fd);
        if (res.ok) {
          setUrl(res.url);
          return;
        }
        setError(
          err instanceof Error && err.message ? err.message : res.error || "Upload failed."
        );
      }
    });
  }

  return (
    <div>
      <label className={labelCls}>{label}</label>

      <input type="hidden" name={name} value={url} />

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={pending}
          className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 text-stone-400 hover:border-amber-700 hover:text-amber-700 transition-colors disabled:opacity-60"
          aria-label={url ? `Replace ${cfg.noun}` : `Upload ${cfg.noun}`}
        >
          <DocIcon />
          {pending && (
            <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/80 text-[9px] font-semibold text-stone-600">
              …
            </span>
          )}
        </button>

        <div className="flex-1 min-w-0">
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="block truncate text-[13px] font-medium text-amber-700 hover:text-stone-900 transition-colors"
            >
              {fileNameFromUrl(url)}
            </a>
          ) : (
            <p className="text-[12px] text-stone-400">{cfg.empty}</p>
          )}
          <div className="flex flex-wrap gap-2 mt-1">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={pending}
              className="text-[12px] tracking-[0.1em] uppercase font-semibold text-amber-700 hover:text-stone-900 transition-colors disabled:opacity-60"
            >
              {pending ? "Uploading…" : url ? "Replace" : "Upload"}
            </button>
            {url && (
              <button
                type="button"
                onClick={() => setUrl("")}
                className="text-[12px] tracking-[0.1em] uppercase font-semibold text-stone-400 hover:text-red-600 transition-colors"
              >
                Remove
              </button>
            )}
          </div>
          <p className="text-[11px] text-stone-400 mt-1.5 leading-relaxed">
            {hint ?? cfg.hint}
          </p>
          {error && <p className="text-[12px] text-red-600 mt-1">{error}</p>}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={cfg.accept}
        hidden
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          // Clear the input so re-picking the same file still fires a change
          // event, otherwise a retry after a failed upload does nothing.
          e.target.value = "";
        }}
      />
    </div>
  );
}
