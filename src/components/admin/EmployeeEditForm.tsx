"use client";

import { useActionState } from "react";
import { updateEmployee, type EmployeeState } from "@/actions/rbac-employees";
import ImageUploadField from "@/components/admin/ImageUploadField";

const fieldCls =
  "w-full border border-stone-200 bg-white px-4 py-3 text-[14px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 transition-colors";
const labelCls = "text-[11px] tracking-[0.2em] uppercase font-semibold text-stone-500 block mb-2";

type EmployeeData = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  employeeCode: string | null;
  profilePhotoUrl: string | null;
  roleId: string;
  notes: string | null;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
};

export default function EmployeeEditForm({
  employee,
  roles,
  canEditRole,
}: {
  employee: EmployeeData;
  roles: { id: string; name: string }[];
  canEditRole: boolean;
}) {
  const action = updateEmployee.bind(null, employee.id);
  const [state, formAction, pending] = useActionState<EmployeeState, FormData>(action, undefined);

  return (
    <form action={formAction} className="max-w-[640px] flex flex-col gap-6">
      {state?.ok && (
        <p className="text-[13px] font-medium text-emerald-700 border border-emerald-200 bg-emerald-50 px-4 py-3 rounded-lg">
          Saved.
        </p>
      )}
      {state?.error && (
        <p className="text-[13px] font-medium text-red-600 border border-red-200 bg-red-50 px-4 py-3 rounded-lg">
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 text-[12px] text-stone-500 bg-stone-50 border border-stone-100 rounded-lg p-4">
        <div><span className="text-stone-400">Email:</span> {employee.email}</div>
        <div><span className="text-stone-400">Status:</span> {employee.status}</div>
        <div><span className="text-stone-400">Created:</span> {new Date(employee.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</div>
        <div><span className="text-stone-400">Last login:</span> {employee.lastLoginAt ? new Date(employee.lastLoginAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "Never"}</div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="fullName" className={labelCls}>Full Name *</label>
          <input id="fullName" name="fullName" defaultValue={employee.fullName} required className={fieldCls} />
        </div>
        <div>
          <label htmlFor="phone" className={labelCls}>Phone Number</label>
          <input id="phone" name="phone" type="tel" defaultValue={employee.phone ?? ""} className={fieldCls} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="jobTitle" className={labelCls}>Job Title</label>
          <input id="jobTitle" name="jobTitle" defaultValue={employee.jobTitle ?? ""} className={fieldCls} />
        </div>
        <div>
          <label htmlFor="employeeCode" className={labelCls}>Employee ID</label>
          <input id="employeeCode" name="employeeCode" defaultValue={employee.employeeCode ?? ""} className={fieldCls} />
        </div>
      </div>

      <ImageUploadField
        name="profilePhotoUrl"
        label="Profile Photo"
        prefix="employee"
        defaultValue={employee.profilePhotoUrl}
        hint="Square photos look best. JPG, PNG or WEBP, up to 20 MB."
      />

      <div>
        <label htmlFor="roleId" className={labelCls}>Role *</label>
        <select id="roleId" name="roleId" defaultValue={employee.roleId} required disabled={!canEditRole} className={`${fieldCls} appearance-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed`}>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
        {!canEditRole && <p className="mt-2 text-[12px] text-stone-400">Only a Super Admin can change this role.</p>}
      </div>

      <div>
        <label htmlFor="notes" className={labelCls}>Internal Notes</label>
        <textarea id="notes" name="notes" rows={3} defaultValue={employee.notes ?? ""} className={`${fieldCls} resize-none`} />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="bg-stone-900 text-white text-[11px] tracking-[0.3em] uppercase font-semibold px-10 py-4 rounded-lg hover:bg-amber-700 transition-colors w-fit disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save Changes"}
      </button>
    </form>
  );
}
