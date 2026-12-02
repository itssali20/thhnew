"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { assignCase, unassignCase } from "@/actions/rbac-assignments";
import type { AssignableEntityType } from "@/lib/rbac/assignments";

export default function AssignSelect({
  entityType,
  entityId,
  employees,
  currentEmployeeId,
  revalidate,
}: {
  entityType: AssignableEntityType;
  entityId: string;
  employees: { id: string; name: string }[];
  currentEmployeeId: string | null;
  revalidate: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onChange(value: string) {
    startTransition(async () => {
      const res = value
        ? await assignCase(entityType, entityId, value, revalidate)
        : await unassignCase(entityType, entityId, revalidate);
      if (res?.error) alert(res.error);
      router.refresh();
    });
  }

  return (
    <select
      defaultValue={currentEmployeeId ?? ""}
      disabled={pending}
      onChange={(e) => onChange(e.target.value)}
      className="text-[11px] border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-700 focus:outline-none focus:border-amber-700 disabled:opacity-50 cursor-pointer bg-white"
    >
      <option value="">Unassigned</option>
      {employees.map((e) => (
        <option key={e.id} value={e.id}>{e.name}</option>
      ))}
    </select>
  );
}
