import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getEmployeeContext } from "@/lib/rbac/permissions";
import EmployeeEditForm from "@/components/admin/EmployeeEditForm";
import TwoFactorSetup from "@/components/admin/TwoFactorSetup";

export const metadata = { title: "Edit Employee, Admin" };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditEmployeePage({ params }: Props) {
  const { id } = await params;
  const [ctx, employee, roles] = await Promise.all([
    getEmployeeContext(),
    db.employee.findUnique({
      where: { id },
      include: { user: true, role: { select: { id: true, name: true, slug: true } } },
    }),
    db.employeeRole.findMany({ orderBy: { order: "asc" } }),
  ]);
  if (!employee) notFound();

  const isOwnProfile = ctx?.employeeId === employee.id;

  return (
    <div>
      <Link href="/admin/employees" className="text-[11px] tracking-[0.2em] uppercase font-medium text-stone-400 hover:text-stone-900 transition-colors">
        ← Employees
      </Link>
      <div className="mt-5 mb-10">
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          {employee.user.name || employee.user.email}
        </h1>
        <p className="text-[14px] text-stone-500 mt-2">{employee.role.name} · {employee.user.email}</p>
      </div>

      <EmployeeEditForm
        employee={{
          id: employee.id,
          fullName: employee.user.name ?? "",
          email: employee.user.email,
          phone: employee.user.phone,
          jobTitle: employee.jobTitle,
          employeeCode: employee.employeeCode,
          profilePhotoUrl: employee.user.image,
          roleId: employee.roleId,
          notes: employee.notes,
          status: employee.status,
          lastLoginAt: employee.lastLoginAt?.toISOString() ?? null,
          createdAt: employee.createdAt.toISOString(),
        }}
        roles={roles.map((r) => ({ id: r.id, name: r.name }))}
        canEditRole={!!ctx?.isSuperAdmin || employee.role.slug !== "super-admin"}
      />

      <div className="max-w-[640px] mt-8">
        <TwoFactorSetup enabled={employee.twoFactorEnabled} isOwnProfile={isOwnProfile} employeeId={employee.id} />
      </div>
    </div>
  );
}
