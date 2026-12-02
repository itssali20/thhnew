"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { EmployeeStatus } from "@prisma/client";
import {
  setEmployeeStatus,
  deleteEmployee,
  resendInvitation,
  resetEmployeePassword,
  forceLogoutEmployee,
} from "@/actions/rbac-employees";

const link = "text-[11px] tracking-[0.1em] uppercase font-semibold transition-colors disabled:opacity-40";

export default function EmployeeRowActions({
  employeeId,
  status,
  roleSlug,
  canEdit,
  canChangeStatus,
  canDelete,
}: {
  employeeId: string;
  status: EmployeeStatus;
  roleSlug: string;
  canEdit: boolean;
  canChangeStatus: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  function run(fn: () => Promise<{ error?: string } | undefined>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (res?.error) return setError(res.error);
      router.refresh();
    });
  }

  return (
    <div className="relative flex items-center justify-end gap-2">
      {error && <span className="absolute right-0 -top-6 text-[10px] text-red-600 whitespace-nowrap">{error}</span>}
      {/* Not shown for PENDING, flipping the status alone wouldn't let them
          sign in yet (they still need to finish the emailed invite), so
          "Resend Invitation" below is the actual useful action there. */}
      {canChangeStatus && (status === "SUSPENDED" || status === "DEACTIVATED") && (
        <button disabled={pending} onClick={() => run(() => setEmployeeStatus(employeeId, "ACTIVE"))} className={`${link} text-emerald-600 hover:text-emerald-800`}>
          Activate
        </button>
      )}
      {canChangeStatus && status === "ACTIVE" && (
        <button disabled={pending} onClick={() => run(() => setEmployeeStatus(employeeId, "SUSPENDED"))} className={`${link} text-amber-600 hover:text-amber-800`}>
          Suspend
        </button>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} className={`${link} text-stone-500 hover:text-stone-900`}>
        More ▾
      </button>

      {open && (
        <div className="absolute right-0 top-6 z-20 w-52 bg-white border border-stone-200 rounded-lg shadow-lg py-1.5 text-left">
          {canEdit && (
            <a href={`/admin/employees/${employeeId}`} className="block px-4 py-2 text-[12px] text-stone-700 hover:bg-stone-50">
              Edit Profile
            </a>
          )}
          {canEdit && (
            <button disabled={pending} onClick={() => run(() => resendInvitation(employeeId))} className="w-full text-left px-4 py-2 text-[12px] text-stone-700 hover:bg-stone-50 disabled:opacity-50">
              Resend Invitation
            </button>
          )}
          {canEdit && (
            <button disabled={pending} onClick={() => run(() => resetEmployeePassword(employeeId))} className="w-full text-left px-4 py-2 text-[12px] text-stone-700 hover:bg-stone-50 disabled:opacity-50">
              Reset Password
            </button>
          )}
          <button disabled={pending} onClick={() => run(() => forceLogoutEmployee(employeeId))} className="w-full text-left px-4 py-2 text-[12px] text-stone-700 hover:bg-stone-50 disabled:opacity-50">
            Force Logout
          </button>
          {canChangeStatus && status !== "DEACTIVATED" && roleSlug !== "super-admin" && (
            <button disabled={pending} onClick={() => run(() => setEmployeeStatus(employeeId, "DEACTIVATED"))} className="w-full text-left px-4 py-2 text-[12px] text-stone-700 hover:bg-stone-50 disabled:opacity-50">
              Deactivate (Archive)
            </button>
          )}
          {canDelete && (
            <button
              disabled={pending}
              onClick={() => {
                if (confirm("Permanently delete this employee's account? This cannot be undone.")) {
                  run(() => deleteEmployee(employeeId));
                }
              }}
              className="w-full text-left px-4 py-2 text-[12px] text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              Delete Account
            </button>
          )}
        </div>
      )}
    </div>
  );
}
