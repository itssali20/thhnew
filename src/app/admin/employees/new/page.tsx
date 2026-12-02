import Link from "next/link";
import { db } from "@/lib/db";
import EmployeeCreateForm from "@/components/admin/EmployeeCreateForm";

export const metadata = { title: "Add Employee, Admin" };

export default async function NewEmployeePage() {
  const roles = await db.employeeRole.findMany({ orderBy: { order: "asc" } });

  return (
    <div>
      <Link href="/admin/employees" className="text-[11px] tracking-[0.2em] uppercase font-medium text-stone-400 hover:text-stone-900 transition-colors">
        ← Employees
      </Link>
      <div className="mt-5 mb-10">
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">Add Employee</h1>
        <p className="text-[14px] text-stone-500 mt-2 max-w-xl">
          Creates their account and role assignment, then emails them a link to set their own password.
          They can&apos;t sign in until they accept it.
        </p>
      </div>

      <EmployeeCreateForm roles={roles.map((r) => ({ id: r.id, name: r.name, description: r.description }))} />
    </div>
  );
}
