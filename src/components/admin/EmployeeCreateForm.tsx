"use client";

import { useState } from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { createEmployee, type EmployeeState } from "@/actions/rbac-employees";
import ImageUploadField from "@/components/admin/ImageUploadField";

const fieldCls =
  "w-full border border-stone-200 bg-white px-4 py-3 text-[14px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 transition-colors";
const labelCls = "text-[11px] tracking-[0.2em] uppercase font-semibold text-stone-500 block mb-2";

export default function EmployeeCreateForm({
  roles,
}: {
  roles: { id: string; name: string; description: string | null }[];
}) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState(roles[0]?.id ?? "");

  async function action(prev: EmployeeState, formData: FormData): Promise<EmployeeState> {
    const res = await createEmployee(prev, formData);
    if (res?.ok) router.push("/admin/employees");
    return res;
  }

  const [state, formAction, pending] = useActionState<EmployeeState, FormData>(action, undefined);
  const roleDescription = roles.find((r) => r.id === selectedRole)?.description;

  return (
    <form action={formAction} className="max-w-[640px] flex flex-col gap-6">
      {state?.error && (
        <p className="text-[13px] font-medium text-red-600 border border-red-200 bg-red-50 px-4 py-3 rounded-lg">
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="fullName" className={labelCls}>Full Name *</label>
          <input id="fullName" name="fullName" required className={fieldCls} />
        </div>
        <div>
          <label htmlFor="email" className={labelCls}>Email Address *</label>
          <input id="email" name="email" type="email" required className={fieldCls} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="phone" className={labelCls}>Phone Number</label>
          <input id="phone" name="phone" type="tel" className={fieldCls} />
        </div>
        <div>
          <label htmlFor="jobTitle" className={labelCls}>Job Title</label>
          <input id="jobTitle" name="jobTitle" placeholder="e.g. Warehouse Dispatcher" className={fieldCls} />
        </div>
      </div>

      <p className="text-[12px] text-stone-400 -mt-2">
        An Employee ID is assigned automatically once this account is created, editable afterward from the employee&apos;s profile.
      </p>

      <ImageUploadField
        name="profilePhotoUrl"
        label="Profile Photo (optional)"
        prefix="employee"
        hint="Square photos look best. JPG, PNG or WEBP, up to 20 MB."
      />

      <div>
        <label htmlFor="roleId" className={labelCls}>Role *</label>
        <select
          id="roleId"
          name="roleId"
          required
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
          className={`${fieldCls} appearance-none cursor-pointer`}
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
        {roleDescription && <p className="mt-2 text-[12px] text-stone-400">{roleDescription}</p>}
        {roles.length === 0 && (
          <p className="mt-2 text-[12px] text-red-500">No roles exist yet, seed the default roles from Roles &amp; Permissions first.</p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending || roles.length === 0}
        className="bg-stone-900 text-white text-[11px] tracking-[0.3em] uppercase font-semibold px-10 py-4 rounded-lg hover:bg-amber-700 transition-colors w-fit disabled:opacity-60"
      >
        {pending ? "Sending Invitation…" : "Create & Send Invitation"}
      </button>
    </form>
  );
}
