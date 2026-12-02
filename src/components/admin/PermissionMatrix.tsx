"use client";

import { useState, useTransition } from "react";
import type { Module, PermissionAction } from "@prisma/client";
import { toggleRolePermission } from "@/actions/rbac-roles";

type ModuleDef = { value: Module; label: string; description: string };
type ActionDef = { value: PermissionAction; label: string; hint: string };

export default function PermissionMatrix({
  roleId,
  modules,
  actions,
  grantedSet,
  editable,
}: {
  roleId: string;
  modules: ModuleDef[];
  actions: ActionDef[];
  grantedSet: string[];
  editable: boolean;
}) {
  const [granted, setGranted] = useState(new Set(grantedSet));
  const [, startTransition] = useTransition();
  const [pendingCell, setPendingCell] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saved">("idle");

  function toggle(module: Module, action: PermissionAction) {
    if (!editable) return;
    const key = `${module}:${action}`;
    const next = new Set(granted);
    const willGrant = !next.has(key);
    willGrant ? next.add(key) : next.delete(key);
    setGranted(next);
    setPendingCell(key);
    startTransition(async () => {
      const res = await toggleRolePermission(roleId, module, action, willGrant);
      if (res?.error) {
        // Revert on failure.
        setGranted((prev) => {
          const reverted = new Set(prev);
          willGrant ? reverted.delete(key) : reverted.add(key);
          return reverted;
        });
        alert(res.error);
      } else {
        setSaveState("saved");
        setTimeout(() => setSaveState("idle"), 1800);
      }
      setPendingCell(null);
    });
  }

  return (
    <div>
      {editable && (
        <div className="flex items-center justify-between gap-3 mb-3 px-1">
          <p className="text-[12px] text-stone-500">
            Changes save automatically as you toggle each permission, no separate save step needed.
          </p>
          <span
            className={`text-[11px] tracking-[0.1em] uppercase font-semibold text-emerald-600 transition-opacity duration-300 ${
              saveState === "saved" ? "opacity-100" : "opacity-0"
            }`}
          >
            ✓ Saved
          </span>
        </div>
      )}
      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-stone-50 border-b border-stone-100 sticky top-0">
            <tr>
              <th className="px-5 py-3 text-[11px] tracking-[0.12em] uppercase text-stone-500 font-semibold sticky left-0 bg-stone-50 min-w-[180px]">
                Module
              </th>
              {actions.map((a) => (
                <th key={a.value} title={a.hint} className="px-2.5 py-3 text-[10px] tracking-[0.08em] uppercase text-stone-500 font-semibold text-center whitespace-nowrap">
                  {a.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {modules.map((m) => (
              <tr key={m.value} className="hover:bg-stone-50/60">
                <td className="px-5 py-2.5 sticky left-0 bg-white">
                  <p className="text-[13px] font-medium text-stone-900">{m.label}</p>
                  <p className="text-[11px] text-stone-400">{m.description}</p>
                </td>
                {actions.map((a) => {
                  const key = `${m.value}:${a.value}`;
                  const checked = granted.has(key);
                  const busy = pendingCell === key;
                  return (
                    <td key={a.value} className="px-2.5 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!editable || busy}
                        onChange={() => toggle(m.value, a.value)}
                        className="accent-amber-700 w-4 h-4 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`${a.label}, ${m.label}`}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}
