"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { updateRole, type RoleState } from "@/actions/rbac-roles";

export default function RenameRoleForm({
  roleId,
  name,
  description,
}: {
  roleId: string;
  name: string;
  description: string;
}) {
  const router = useRouter();
  const action = updateRole.bind(null, roleId);

  async function wrapped(prev: RoleState, formData: FormData): Promise<RoleState> {
    const res = await action(prev, formData);
    if (res?.ok) router.refresh();
    return res;
  }

  const [state, formAction, pending] = useActionState<RoleState, FormData>(wrapped, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {state?.error && <p className="text-[11px] text-red-600">{state.error}</p>}
      <input
        name="name"
        defaultValue={name}
        required
        className="border border-stone-200 bg-white px-3 py-2 text-[13px] rounded-lg focus:outline-none focus:border-amber-700 w-64"
      />
      <textarea
        name="description"
        defaultValue={description}
        rows={2}
        className="border border-stone-200 bg-white px-3 py-2 text-[12px] rounded-lg focus:outline-none focus:border-amber-700 w-64 resize-none"
      />
      <button
        type="submit"
        disabled={pending}
        className="text-[11px] tracking-[0.2em] uppercase font-semibold bg-stone-900 text-white px-4 py-2 rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-60 w-fit"
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
