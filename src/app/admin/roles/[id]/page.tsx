import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getEmployeeContext } from "@/lib/rbac/permissions";
import { MODULES, ACTIONS } from "@/lib/rbac/modules";
import PermissionMatrix from "@/components/admin/PermissionMatrix";
import RenameRoleForm from "@/components/admin/RenameRoleForm";

export const metadata = { title: "Role Permissions, Admin" };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function RolePermissionsPage({ params }: Props) {
  const { id } = await params;
  const [ctx, role] = await Promise.all([
    getEmployeeContext(),
    db.employeeRole.findUnique({ where: { id }, include: { permissions: true } }),
  ]);
  if (!role) notFound();

  const canManage = !!ctx?.isSuperAdmin;
  const isSuperAdminRole = role.slug === "super-admin";

  const grantedSet = new Set(role.permissions.map((p) => `${p.module}:${p.action}`));

  return (
    <div>
      <Link href="/admin/roles" className="text-[11px] tracking-[0.2em] uppercase font-medium text-stone-400 hover:text-stone-900 transition-colors">
        ← Roles &amp; Permissions
      </Link>

      <div className="mt-5 mb-8 flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">{role.name}</h1>
          {role.description && <p className="text-[14px] text-stone-500 mt-2 max-w-xl">{role.description}</p>}
          {isSuperAdminRole && (
            <p className="text-[12px] text-amber-700 mt-2">
              The Super Admin role always has full access to every module and action, it can&apos;t be edited.
            </p>
          )}
          {!canManage && (
            <p className="text-[12px] text-stone-400 mt-2">Read-only, only a Super Admin can change permissions.</p>
          )}
        </div>
        {canManage && !role.isSystem && (
          <div className="bg-white border border-stone-200 rounded-xl shadow-sm p-5 w-full sm:w-auto">
            <RenameRoleForm roleId={role.id} name={role.name} description={role.description ?? ""} />
          </div>
        )}
      </div>

      <PermissionMatrix
        roleId={role.id}
        modules={MODULES}
        actions={ACTIONS}
        grantedSet={Array.from(grantedSet)}
        editable={canManage && !isSuperAdminRole}
      />

      <div className="mt-8 text-right">
        <Link
          href="/admin/roles"
          className="inline-block bg-stone-900 hover:bg-amber-700 text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-8 py-3.5 rounded-lg transition-colors"
        >
          Done, Back to Roles
        </Link>
      </div>
    </div>
  );
}
