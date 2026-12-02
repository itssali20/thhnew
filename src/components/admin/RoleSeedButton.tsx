"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { runDefaultRoleSeed } from "@/actions/rbac-roles";

export default function RoleSeedButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setMessage(null);
            const res = await runDefaultRoleSeed();
            if (!res.ok) return setMessage(res.error);
            setMessage(`+${res.result.rolesCreated} roles · +${res.result.permissionsCreated} permissions`);
            router.refresh();
          })
        }
        className="bg-stone-900 text-white text-[11px] tracking-[0.3em] uppercase font-semibold px-8 py-3.5 rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-60"
      >
        {pending ? "Seeding…" : "Seed 8 Default Roles"}
      </button>
      {message && <p className="text-[11px] text-stone-500">{message}</p>}
    </div>
  );
}
