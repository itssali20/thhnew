import Link from "next/link";
import { db } from "@/lib/db";
import { getEmployeeContext } from "@/lib/rbac/permissions";
import RoleSeedButton from "@/components/admin/RoleSeedButton";
import CreateRoleForm from "@/components/admin/CreateRoleForm";
import DeleteRoleButton from "@/components/admin/DeleteRoleButton";

export const metadata = { title: "Roles & Permissions, Admin" };

export default async function AdminRolesPage() {
  const [ctx, roles] = await Promise.all([
    getEmployeeContext(),
    db.employeeRole.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { employees: true, permissions: true } } },
    }),
  ]);

  const canManage = !!ctx?.isSuperAdmin;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Administration</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
            Roles &amp; Permissions <span className="text-stone-300 text-3xl">({roles.length})</span>
          </h1>
          <p className="text-[14px] text-stone-500 mt-2 max-w-2xl">
            Every module and action an employee can be granted. Only a Super Admin can create roles or change
            permissions, everyone else sees this read-only.
          </p>
        </div>
        {canManage && roles.length === 0 && <RoleSeedButton />}
      </div>

      {canManage && (
        <div className="bg-white border border-stone-200 rounded-xl shadow-sm p-6 max-w-lg">
          <p className="text-[11px] tracking-[0.2em] uppercase font-semibold text-stone-500 mb-4">Add Custom Role</p>
          <CreateRoleForm />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {roles.map((r) => (
          <div key={r.id} className="bg-white border border-stone-200 rounded-xl shadow-sm p-6 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[15px] font-semibold text-stone-900">{r.name}</p>
                {r.isSystem && <span className="text-[10px] tracking-widest uppercase font-semibold text-amber-700">Default Role</span>}
              </div>
              <span className="text-[11px] text-stone-400 whitespace-nowrap">{r._count.employees} employee{r._count.employees === 1 ? "" : "s"}</span>
            </div>
            {r.description && <p className="text-[13px] text-stone-500 leading-relaxed">{r.description}</p>}
            <p className="text-[11px] text-stone-400">{r._count.permissions} permission{r._count.permissions === 1 ? "" : "s"} granted</p>
            <div className="flex items-center gap-4 mt-1">
              <Link href={`/admin/roles/${r.id}`} className="text-[11px] tracking-[0.14em] uppercase font-semibold text-amber-700 hover:text-amber-800">
                {canManage ? "Edit Permissions" : "View Permissions"} →
              </Link>
              {canManage && !r.isSystem && r._count.employees === 0 && <DeleteRoleButton roleId={r.id} roleName={r.name} />}
            </div>
          </div>
        ))}
        {roles.length === 0 && (
          <p className="text-[14px] text-stone-400 col-span-full text-center py-14 border border-stone-200 rounded-xl bg-white">
            No roles yet. Seed the 8 default roles to get started.
          </p>
        )}
      </div>
    </div>
  );
}
