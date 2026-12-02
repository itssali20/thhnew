"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createCategoryNode,
  updateCategoryNode,
  updateCategoryNodeImage,
  toggleCategoryNodeActive,
  deleteCategoryNode,
  reorderCategoryNode,
} from "@/actions/taxonomy";
import { uploadAdminFile } from "@/lib/admin-upload-client";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  order: number;
  active: boolean;
  /** The photo actually live on the homepage right now (upload, or the curated/generic fallback). */
  image: string | null;
  /** True only once an admin has explicitly uploaded a photo, false while still showing the fallback. */
  hasCustomImage: boolean;
  depth: number; // 0 = main category, 1 = subcategory, 2 = child category, ...
};

/**
 * Inline photo uploader for a main category's homepage tile (see
 * CategoryGrid). Only shown for top-level rows, subcategories don't have
 * their own tile anywhere on the storefront yet. Always previews whatever
 * photo is actually live right now, admin upload or the curated fallback,
 * so the admin never sees a blank box for a category that already has a
 * real photo showing on the site.
 */
function CategoryPhotoCell({ id, image, hasCustomImage }: { id: string; image: string | null; hasCustomImage: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(image);
  const [isCustom, setIsCustom] = useState(hasCustomImage);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onPick(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);
    uploadAdminFile(file, "category", "image").then(async (res) => {
      if (!res.ok) {
        setError(res.error);
        setUploading(false);
        return;
      }
      setUrl(res.url);
      setIsCustom(true);
      await updateCategoryNodeImage(id, res.url);
      setUploading(false);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-dashed border-stone-300 bg-stone-50 text-stone-400 hover:border-amber-700 hover:text-amber-700 transition-colors flex items-center justify-center disabled:opacity-60"
        aria-label={url ? "Replace category photo" : "Upload category photo"}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-3.6-3.6a2 2 0 0 0-2.8 0L6 20" />
          </svg>
        )}
        {uploading && (
          <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-[9px] font-semibold text-stone-600">
            …
          </span>
        )}
      </button>
      <span className="flex flex-col">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="text-[11px] tracking-[0.1em] uppercase font-semibold text-amber-700 hover:text-stone-900 transition-colors disabled:opacity-60 text-left"
        >
          {url ? "Replace" : "Upload"}
        </button>
        <span className="text-[10px] text-stone-400">
          {isCustom ? "Custom photo" : "Default photo, shown until replaced"}
        </span>
      </span>
      {error && <p className="text-[11px] text-red-600">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => onPick(e.target.files?.[0])}
      />
    </div>
  );
}

/** Flatten the tree (already ordered by depth/order from the server) into indented rows. */
function buildTree(nodes: CategoryRow[]): CategoryRow[] {
  const byParent = new Map<string | null, CategoryRow[]>();
  for (const n of nodes) {
    const list = byParent.get(n.parentId) ?? [];
    list.push(n);
    byParent.set(n.parentId, list);
  }
  for (const list of byParent.values()) list.sort((a, b) => a.order - b.order);

  const out: CategoryRow[] = [];
  function walk(parentId: string | null, depth: number) {
    for (const n of byParent.get(parentId) ?? []) {
      out.push({ ...n, depth });
      walk(n.id, depth + 1);
    }
  }
  walk(null, 0);
  return out;
}

export default function CategoryTreeManager({ items }: { items: CategoryRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingParentId, setEditingParentId] = useState("");

  const tree = buildTree(items);
  // Options for the parent picker, indented to show depth, every existing
  // category can be a parent, which is what makes arbitrary-depth nesting
  // possible (main -> sub -> child -> ...) without any code change.
  const parentOptions = tree.map((n) => ({ id: n.id, label: `${" ".repeat(n.depth)}${n.name}` }));

  function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("name", trimmed);
      fd.set("parentId", parentId);
      const res = await createCategoryNode(undefined, fd);
      if (res?.error) return setError(res.error);
      setName("");
      setParentId("");
      router.refresh();
    });
  }

  function submitRename(id: string) {
    const trimmed = editingName.trim();
    if (!trimmed) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.set("name", trimmed);
      fd.set("parentId", editingParentId);
      const res = await updateCategoryNode(id, undefined, fd);
      if (!res?.error) {
        setEditingId(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-8 items-start">
      <form onSubmit={submitCreate} className="bg-white border border-stone-200 rounded-xl shadow-sm p-6">
        <p className="text-[11px] tracking-[0.2em] uppercase font-semibold text-stone-500 mb-4">
          Add Category
        </p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          className="w-full border border-stone-200 bg-white px-4 py-3 text-[14px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 transition-colors mb-3"
        />
        <label className="text-[11px] tracking-[0.16em] uppercase font-semibold text-stone-500 block mb-2">
          Parent (leave blank for a main category)
        </label>
        <select
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          className="w-full border border-stone-200 bg-white px-4 py-3 text-[14px] text-stone-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 transition-colors mb-4"
        >
          <option value="">None (main category), </option>
          {parentOptions.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </select>
        {error && <p className="text-[13px] text-red-600 mb-3">{error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="bg-stone-900 text-white text-[11px] tracking-[0.3em] uppercase font-semibold px-8 py-3.5 rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-60"
        >
          {pending ? "Saving…" : "Create"}
        </button>
      </form>

      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        {tree.length === 0 ? (
          <p className="text-[14px] font-light text-stone-400 p-10 text-center">No categories yet.</p>
        ) : (
          // overflow-x-auto: this table has 6 columns including a Photo
          // uploader and a 3-button Actions cell, on a narrower window (or
          // next to the admin sidebar) it doesn't fit, and without a scroll
          // affordance here the Actions column, Delete included, was
          // silently clipped off the right edge with no way to reach it.
          <div className="overflow-x-auto">
          <table className="w-full text-left min-w-215">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                <th className="px-6 py-3.5 w-20">Order</th>
                <th className="px-6 py-3.5">Name</th>
                <th className="px-6 py-3.5">Photo</th>
                <th className="px-6 py-3.5">Slug</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {tree.map((item) => {
                const siblings = tree.filter((n) => n.parentId === item.parentId);
                const idx = siblings.findIndex((n) => n.id === item.id);
                return (
                  <tr key={item.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          disabled={pending || idx === 0}
                          onClick={() => startTransition(async () => { await reorderCategoryNode(item.id, "up"); router.refresh(); })}
                          className="text-stone-400 hover:text-stone-900 disabled:opacity-20 transition-colors"
                          aria-label="Move up"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          disabled={pending || idx === siblings.length - 1}
                          onClick={() => startTransition(async () => { await reorderCategoryNode(item.id, "down"); router.refresh(); })}
                          className="text-stone-400 hover:text-stone-900 disabled:opacity-20 transition-colors"
                          aria-label="Move down"
                        >
                          ▼
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[14px] font-medium text-stone-900">
                      <span style={{ paddingLeft: `${item.depth * 20}px` }} className="inline-flex items-center gap-2">
                        {editingId === item.id ? (
                          <span className="flex flex-col gap-2">
                            <input
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              autoFocus
                              className="border border-stone-200 rounded-lg px-3 py-1.5 text-[14px] focus:outline-none focus:border-amber-700"
                            />
                            <select
                              value={editingParentId}
                              onChange={(e) => setEditingParentId(e.target.value)}
                              className="border border-stone-200 rounded-lg px-3 py-1.5 text-[12px] focus:outline-none focus:border-amber-700"
                            >
                              <option value="">None (main category), </option>
                              {parentOptions.filter((o) => o.id !== item.id).map((o) => (
                                <option key={o.id} value={o.id}>{o.label}</option>
                              ))}
                            </select>
                          </span>
                        ) : (
                          item.name
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {item.depth === 0 ? (
                        <CategoryPhotoCell id={item.id} image={item.image} hasCustomImage={item.hasCustomImage} />
                      ) : (
                        <span className="text-[11px] text-stone-300">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-[13px] font-mono text-stone-400">{item.slug}</td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full ${item.active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500"}`}>
                        {item.active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-3">
                        {editingId === item.id ? (
                          <>
                            <button type="button" onClick={() => submitRename(item.id)} className="text-[11px] tracking-[0.12em] uppercase font-semibold text-amber-700 hover:text-amber-800 transition-colors">Save</button>
                            <button type="button" onClick={() => setEditingId(null)} className="text-[11px] tracking-[0.12em] uppercase font-semibold text-stone-400 hover:text-stone-700 transition-colors">Cancel</button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => { setEditingId(item.id); setEditingName(item.name); setEditingParentId(item.parentId ?? ""); }}
                            className="text-[11px] tracking-[0.12em] uppercase font-semibold text-stone-500 hover:text-stone-900 transition-colors"
                          >
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => startTransition(async () => { await toggleCategoryNodeActive(item.id, !item.active); router.refresh(); })}
                          className="text-[11px] tracking-[0.12em] uppercase font-semibold text-stone-500 hover:text-stone-900 transition-colors disabled:opacity-50"
                        >
                          {item.active ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => {
                            const childCount = tree.filter((n) => n.parentId === item.id).length;
                            const warning = childCount > 0
                              ? `Delete "${item.name}" and its ${childCount} subcategory/subcategories? This cannot be undone.`
                              : `Delete "${item.name}"? This cannot be undone.`;
                            if (!confirm(warning)) return;
                            startTransition(async () => { await deleteCategoryNode(item.id); router.refresh(); });
                          }}
                          className="text-[11px] tracking-[0.12em] uppercase font-semibold text-red-500 hover:text-red-700 transition-colors disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  );
}
