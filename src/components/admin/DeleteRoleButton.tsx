"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteRole } from "@/actions/rbac-roles";

export default function DeleteRoleButton({ roleId, roleName }: { roleId: string; roleName: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Delete the "${roleName}" role? This cannot be undone.`)) return;
        startTransition(async () => {
          const res = await deleteRole(roleId);
          if (res?.error) alert(res.error);
          router.refresh();
        });
      }}
      className="text-[11px] tracking-[0.14em] uppercase font-semibold text-red-500 hover:text-red-700 transition-colors disabled:opacity-50"
    >
      Delete
    </button>
  );
}
