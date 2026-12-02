"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { createRole, type RoleState } from "@/actions/rbac-roles";

export default function CreateRoleForm() {
  const router = useRouter();

  async function action(prev: RoleState, formData: FormData): Promise<RoleState> {
    const res = await createRole(prev, formData);
    if (res?.ok) router.refresh();
    return res;
  }

  const [state, formAction, pending] = useActionState<RoleState, FormData>(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state?.error && <p className="text-[12px] text-red-600">{state.error}</p>}
      <div>
        <input
          name="name"
          placeholder="e.g. Warranty Specialist"
          required
          className="w-full border border-stone-200 bg-white px-4 py-3 text-[14px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700"
        />
      </div>
      <div>
        <textarea
          name="description"
          placeholder="What this role is for (optional)"
          rows={2}
          className="w-full border border-stone-200 bg-white px-4 py-3 text-[13px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 resize-none"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="bg-stone-900 text-white text-[11px] tracking-[0.25em] uppercase font-semibold px-6 py-3 rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-60 w-fit"
      >
        {pending ? "Creating…" : "Create Role"}
      </button>
    </form>
  );
}
