"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { TaxonomyState } from "@/actions/taxonomy";

export type FlatTaxon = {
  id: string;
  name: string;
  slug: string;
  order: number;
  active: boolean;
};

type Actions = {
  create: (prev: TaxonomyState, formData: FormData) => Promise<TaxonomyState>;
  update: (id: string, prev: TaxonomyState, formData: FormData) => Promise<TaxonomyState>;
  toggleActive: (id: string, active: boolean) => Promise<TaxonomyState>;
  remove: (id: string) => Promise<TaxonomyState>;
  reorder: (id: string, direction: "up" | "down") => Promise<TaxonomyState>;
};

/**
 * Shared CRUD + reorder + enable/disable UI for the three flat taxonomies, 
 * Space, Collection, Style. All three share the identical id/name/slug/order/
 * active shape, so one component drives all three admin pages.
 */
export default function FlatTaxonomyManager({
  label,
  items,
  actions,
}: {
  label: string;
  items: FlatTaxon[];
  actions: Actions;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("name", trimmed);
      const res = await actions.create(undefined, fd);
      if (res?.error) return setError(res.error);
      setName("");
      router.refresh();
    });
  }

  function submitRename(id: string) {
    const trimmed = editingName.trim();
    if (!trimmed) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.set("name", trimmed);
      const res = await actions.update(id, undefined, fd);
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
          Add {label}
        </p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          className="w-full border border-stone-200 bg-white px-4 py-3 text-[14px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 transition-colors mb-4"
        />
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
        {items.length === 0 ? (
          <p className="text-[14px] font-light text-stone-400 p-10 text-center">
            No {label.toLowerCase()}s yet.
          </p>
        ) : (
          // overflow-x-auto: on a narrower window (or next to the admin
          // sidebar) this table's 5 columns, Actions included, don't fit,
          // and without a scroll affordance here Delete was silently
          // clipped off the right edge with no way to reach it.
          <div className="overflow-x-auto">
          <table className="w-full text-left min-w-170">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                <th className="px-6 py-3.5 w-20">Order</th>
                <th className="px-6 py-3.5">Name</th>
                <th className="px-6 py-3.5">Slug</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {items.map((item, i) => (
                <tr key={item.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        disabled={pending || i === 0}
                        onClick={() => startTransition(async () => { await actions.reorder(item.id, "up"); router.refresh(); })}
                        className="text-stone-400 hover:text-stone-900 disabled:opacity-20 transition-colors"
                        aria-label="Move up"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        disabled={pending || i === items.length - 1}
                        onClick={() => startTransition(async () => { await actions.reorder(item.id, "down"); router.refresh(); })}
                        className="text-stone-400 hover:text-stone-900 disabled:opacity-20 transition-colors"
                        aria-label="Move down"
                      >
                        ▼
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-[14px] font-medium text-stone-900">
                    {editingId === item.id ? (
                      <input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && submitRename(item.id)}
                        autoFocus
                        className="border border-stone-200 rounded-lg px-3 py-1.5 text-[14px] focus:outline-none focus:border-amber-700"
                      />
                    ) : (
                      item.name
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
                          onClick={() => { setEditingId(item.id); setEditingName(item.name); }}
                          className="text-[11px] tracking-[0.12em] uppercase font-semibold text-stone-500 hover:text-stone-900 transition-colors"
                        >
                          Rename
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => startTransition(async () => { await actions.toggleActive(item.id, !item.active); router.refresh(); })}
                        className="text-[11px] tracking-[0.12em] uppercase font-semibold text-stone-500 hover:text-stone-900 transition-colors disabled:opacity-50"
                      >
                        {item.active ? "Disable" : "Enable"}
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => {
                          if (!confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
                          startTransition(async () => { await actions.remove(item.id); router.refresh(); });
                        }}
                        className="text-[11px] tracking-[0.12em] uppercase font-semibold text-red-500 hover:text-red-700 transition-colors disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  );
}
