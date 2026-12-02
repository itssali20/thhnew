"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createFilterGroup, updateFilterGroup, toggleFilterGroupActive, deleteFilterGroup, reorderFilterGroup,
  createFilterValue, updateFilterValue, toggleFilterValueActive, deleteFilterValue, reorderFilterValue,
  runFilterSeed,
} from "@/actions/filters";
import type { FilterGroupWithValues } from "@/lib/filters";

const statusPill = (active: boolean) =>
  `text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full ${
    active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500"
  }`;
const linkBtn = "text-[11px] tracking-[0.12em] uppercase font-semibold transition-colors disabled:opacity-40";

export default function FilterManager({ groups }: { groups: FilterGroupWithValues[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [newGroup, setNewGroup] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [seedMsg, setSeedMsg] = useState<string | null>(null);

  const run = (fn: () => Promise<{ error?: string } | undefined | void>) =>
    startTransition(async () => {
      setError(null);
      const res = await fn();
      if (res && "error" in res && res.error) return setError(res.error);
      router.refresh();
    });

  return (
    <div className="space-y-8">
      {/* Header actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = newGroup.trim();
            if (!name) return;
            run(async () => {
              const fd = new FormData();
              fd.set("name", name);
              const res = await createFilterGroup(undefined, fd);
              if (!res?.error) setNewGroup("");
              return res;
            });
          }}
          className="flex items-end gap-3"
        >
          <div>
            <label className="text-[11px] tracking-[0.2em] uppercase font-semibold text-stone-500 block mb-2">
              Add filter
            </label>
            <input
              value={newGroup}
              onChange={(e) => setNewGroup(e.target.value)}
              placeholder="e.g. Beam Angle"
              className="border border-stone-200 bg-white px-4 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 w-64"
            />
          </div>
          <button
            type="submit"
            disabled={pending}
            className="bg-stone-900 text-white text-[11px] tracking-[0.3em] uppercase font-semibold px-6 py-3 rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-60"
          >
            Create
          </button>
        </form>

        <div className="flex flex-col items-end gap-1.5">
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setSeedMsg(null);
                const res = await runFilterSeed();
                if (!res.ok) return setSeedMsg(res.error);
                const r = res.result;
                setSeedMsg(
                  `+${r.groupsCreated} filters · +${r.valuesCreated} options · +${r.roomsCreated} rooms · +${r.stylesCreated} styles · +${r.finishLinksCreated} finish + ${r.smartLinksCreated} smart links`
                );
                router.refresh();
              })
            }
            className="bg-white border border-stone-200 text-stone-700 text-[11px] tracking-[0.15em] uppercase font-medium px-5 py-2.5 rounded-lg hover:border-amber-700 hover:text-amber-700 transition-colors disabled:opacity-50"
          >
            {pending ? "Seeding…" : "Seed Default Filters"}
          </button>
          {seedMsg && <p className="text-[11px] text-stone-500 max-w-[340px] text-right">{seedMsg}</p>}
        </div>
      </div>

      {error && <p className="text-[13px] text-red-600">{error}</p>}

      {groups.length === 0 ? (
        <p className="text-[14px] font-light text-stone-400 border border-stone-200 rounded-xl p-10 text-center">
          No filters yet. Click “Seed Default Filters” to create the standard set (Finish, Color,
          Light Color / CCT, Dimmable, Smart Compatible, Width / Size), or add one above.
        </p>
      ) : (
        <div className="space-y-5">
          {groups.map((group, gi) => (
            <FilterGroupCard
              key={group.id}
              group={group}
              isFirst={gi === 0}
              isLast={gi === groups.length - 1}
              pending={pending}
              run={run}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FilterGroupCard({
  group,
  isFirst,
  isLast,
  pending,
  run,
}: {
  group: FilterGroupWithValues;
  isFirst: boolean;
  isLast: boolean;
  pending: boolean;
  run: (fn: () => Promise<{ error?: string } | undefined | void>) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [renameVal, setRenameVal] = useState(group.name);
  const [newValue, setNewValue] = useState("");
  const [editingValueId, setEditingValueId] = useState<string | null>(null);
  const [editingValueName, setEditingValueName] = useState("");

  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
      {/* Group header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-stone-100 bg-stone-50">
        <div className="flex flex-col">
          <button type="button" disabled={pending || isFirst} onClick={() => run(() => reorderFilterGroup(group.id, "up"))} className="text-stone-400 hover:text-stone-900 disabled:opacity-20 leading-none" aria-label="Move up">▲</button>
          <button type="button" disabled={pending || isLast} onClick={() => run(() => reorderFilterGroup(group.id, "down"))} className="text-stone-400 hover:text-stone-900 disabled:opacity-20 leading-none" aria-label="Move down">▼</button>
        </div>

        {renaming ? (
          <input
            value={renameVal}
            onChange={(e) => setRenameVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const fd = new FormData();
                fd.set("name", renameVal.trim());
                run(async () => { const r = await updateFilterGroup(group.id, undefined, fd); if (!r?.error) setRenaming(false); return r; });
              }
            }}
            autoFocus
            className="border border-stone-200 rounded-lg px-3 py-1.5 text-[15px] font-semibold focus:outline-none focus:border-amber-700"
          />
        ) : (
          <h3 className="text-[15px] font-semibold text-stone-900">{group.name}</h3>
        )}
        <span className="text-[12px] font-mono text-stone-400">{group.slug}</span>
        <span className={statusPill(group.active)}>{group.active ? "Active" : "Disabled"}</span>

        <div className="ml-auto flex items-center gap-3">
          {renaming ? (
            <>
              <button type="button" onClick={() => { const fd = new FormData(); fd.set("name", renameVal.trim()); run(async () => { const r = await updateFilterGroup(group.id, undefined, fd); if (!r?.error) setRenaming(false); return r; }); }} className={`${linkBtn} text-amber-700 hover:text-amber-800`}>Save</button>
              <button type="button" onClick={() => { setRenaming(false); setRenameVal(group.name); }} className={`${linkBtn} text-stone-400 hover:text-stone-700`}>Cancel</button>
            </>
          ) : (
            <button type="button" onClick={() => setRenaming(true)} className={`${linkBtn} text-stone-500 hover:text-stone-900`}>Rename</button>
          )}
          <button type="button" disabled={pending} onClick={() => run(() => toggleFilterGroupActive(group.id, !group.active))} className={`${linkBtn} text-stone-500 hover:text-stone-900`}>{group.active ? "Disable" : "Enable"}</button>
          <button type="button" disabled={pending} onClick={() => { if (confirm(`Delete the "${group.name}" filter and all its options? This cannot be undone.`)) run(() => deleteFilterGroup(group.id)); }} className={`${linkBtn} text-red-500 hover:text-red-700`}>Delete</button>
        </div>
      </div>

      {/* Values */}
      <div className="p-5">
        <div className="flex flex-wrap gap-2 mb-4">
          {group.values.length === 0 ? (
            <p className="text-[13px] text-stone-400">No options yet.</p>
          ) : (
            group.values.map((v, vi) => (
              <div key={v.id} className={`group inline-flex items-center gap-1.5 border rounded-full pl-3 pr-1.5 py-1 ${v.active ? "border-stone-200 bg-white" : "border-stone-100 bg-stone-50 opacity-60"}`}>
                <button type="button" disabled={pending || vi === 0} onClick={() => run(() => reorderFilterValue(v.id, "up"))} className="text-stone-300 hover:text-stone-700 disabled:opacity-0 text-[10px]" aria-label="Move up">◀</button>
                {editingValueId === v.id ? (
                  <input
                    value={editingValueName}
                    onChange={(e) => setEditingValueName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { const fd = new FormData(); fd.set("name", editingValueName.trim()); run(async () => { const r = await updateFilterValue(v.id, undefined, fd); if (!r?.error) setEditingValueId(null); return r; }); } }}
                    autoFocus
                    className="border border-stone-200 rounded px-1.5 py-0.5 text-[13px] w-24 focus:outline-none focus:border-amber-700"
                  />
                ) : (
                  <button type="button" onClick={() => { setEditingValueId(v.id); setEditingValueName(v.name); }} className="text-[13px] text-stone-700 hover:text-amber-700" title="Rename">{v.name}</button>
                )}
                <button type="button" disabled={pending || vi === group.values.length - 1} onClick={() => run(() => reorderFilterValue(v.id, "down"))} className="text-stone-300 hover:text-stone-700 disabled:opacity-0 text-[10px]" aria-label="Move down">▶</button>
                <button type="button" disabled={pending} onClick={() => run(() => toggleFilterValueActive(v.id, !v.active))} className="text-stone-300 hover:text-stone-700 text-[11px] px-1" title={v.active ? "Disable" : "Enable"}>{v.active ? "○" : "●"}</button>
                <button type="button" disabled={pending} onClick={() => { if (confirm(`Delete option "${v.name}"?`)) run(() => deleteFilterValue(v.id)); }} className="text-red-300 hover:text-red-600 text-[13px] w-5 h-5 rounded-full flex items-center justify-center" title="Delete">×</button>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = newValue.trim();
            if (!name) return;
            const fd = new FormData();
            fd.set("name", name);
            run(async () => { const r = await createFilterValue(group.id, undefined, fd); if (!r?.error) setNewValue(""); return r; });
          }}
          className="flex items-center gap-2"
        >
          <input
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder="Add an option…"
            className="border border-stone-200 bg-white px-3 py-2 text-[13px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 w-52"
          />
          <button type="submit" disabled={pending} className="border border-stone-200 text-stone-700 text-[11px] tracking-[0.12em] uppercase font-semibold px-4 py-2 rounded-lg hover:border-amber-700 hover:text-amber-700 transition-colors disabled:opacity-50">Add</button>
        </form>
      </div>
    </div>
  );
}
