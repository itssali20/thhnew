"use client";

import { useState, useTransition } from "react";
import { curateGalleryDesign } from "@/actions/admin";
import { GALLERY_CATEGORIES } from "@/lib/design/constants";

export default function GalleryControls({
  projectId,
  initialFeatured,
  initialCategory,
  initialTitle,
}: {
  projectId: string;
  initialFeatured: boolean;
  initialCategory: string | null;
  initialTitle: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [featured, setFeatured] = useState(initialFeatured);
  const [category, setCategory] = useState(initialCategory ?? "");
  const [title, setTitle] = useState(initialTitle ?? "");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState(0);

  function save(nextFeatured: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await curateGalleryDesign(projectId, {
        featured: nextFeatured,
        category: category || null,
        title: title || null,
      });
      if (res?.error) {
        setError(res.error);
        return;
      }
      setFeatured(nextFeatured);
      setSavedAt(Date.now());
    });
  }

  return (
    <div className="text-left">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full transition-colors ${
          featured
            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "bg-stone-100 text-stone-500 hover:bg-stone-200"
        }`}
      >
        {featured ? "● In Gallery" : "Add to Gallery"}
      </button>

      {open && (
        <div className="mt-2 w-56 space-y-2 rounded-lg border border-stone-200 bg-white p-3 shadow-lg">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Display title (optional)"
            className="w-full rounded border border-stone-200 px-2.5 py-1.5 text-[12px] text-stone-800 focus:border-amber-500 focus:outline-none"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded border border-stone-200 px-2.5 py-1.5 text-[12px] text-stone-800 focus:border-amber-500 focus:outline-none"
          >
            <option value="">Choose category…</option>
            {GALLERY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {error && <p className="text-[11px] text-red-600">{error}</p>}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => save(true)}
              disabled={pending}
              className="flex-1 rounded bg-stone-900 px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-white hover:bg-amber-700 disabled:opacity-50"
            >
              {featured ? "Update" : "Publish"}
            </button>
            {featured && (
              <button
                type="button"
                onClick={() => save(false)}
                disabled={pending}
                className="rounded border border-stone-200 px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-stone-500 hover:bg-stone-50 disabled:opacity-50"
              >
                Remove
              </button>
            )}
          </div>
          {savedAt > 0 && !pending && !error && (
            <p className="text-[11px] text-emerald-600">Saved ✓</p>
          )}
        </div>
      )}
    </div>
  );
}
