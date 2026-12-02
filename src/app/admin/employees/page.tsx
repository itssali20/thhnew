import Link from "next/link";
import { db } from "@/lib/db";
import { getEmployeeContext, hasPermission } from "@/lib/rbac/permissions";
import EmployeeRowActions from "@/components/admin/EmployeeRowActions";
import SetupOwnProfileBanner from "@/components/admin/SetupOwnProfileBanner";

export const metadata = { title: "Employees, Admin" };

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-sky-50 text-sky-700 border-sky-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SUSPENDED: "bg-amber-50 text-amber-700 border-amber-200",
  DEACTIVATED: "bg-stone-100 text-stone-500 border-stone-200",
};

function fmtDate(d: Date | null) {
  if (!d) return ", ";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
function fmtDateTime(d: Date | null) {
  if (!d) return "Never";
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

interface Props {
  searchParams: Promise<{ q?: string }>;
}

export default async function AdminEmployeesPage({ searchParams }: Props) {
  const ctx = await getEmployeeContext();
  const canCreate = hasPermission(ctx, "EMPLOYEES", "CREATE");
  const canChangeStatus = hasPermission(ctx, "EMPLOYEES", "CHANGE_STATUS");
  const canDelete = hasPermission(ctx, "EMPLOYEES", "DELETE");
  const canEdit = hasPermission(ctx, "EMPLOYEES", "EDIT");

  const { q } = await searchParams;
  const query = (q ?? "").trim();

  const [allEmployees, needsOwnProfile] = await Promise.all([
    db.employee.findMany({
      include: { user: { select: { name: true, email: true, phone: true, image: true } }, role: { select: { name: true, slug: true } } },
      orderBy: { createdAt: "desc" },
    }),
    (async () => (ctx && !ctx.employeeId ? true : false))(),
  ]);

  // Filtered in memory: the employee list is small (staff accounts, not
  // customers), and the match spans several joined/optional fields (role
  // name, job title, employee code) that aren't worth a separate query.
  const employees = query
    ? allEmployees.filter((e) => {
        const q2 = query.toLowerCase();
        return (
          (e.user.name ?? "").toLowerCase().includes(q2) ||
          e.user.email.toLowerCase().includes(q2) ||
          e.role.name.toLowerCase().includes(q2) ||
          (e.jobTitle ?? "").toLowerCase().includes(q2) ||
          (e.employeeCode ?? "").toLowerCase().includes(q2)
        );
      })
    : allEmployees;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Administration</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
            Employees{" "}
            <span className="text-stone-300 text-3xl">
              ({employees.length}{query ? ` of ${allEmployees.length}` : ""})
            </span>
          </h1>
          <p className="text-[14px] text-stone-500 mt-2 max-w-xl">
            Manually add staff accounts, assign roles, and control exactly what each employee can see and do.
          </p>
        </div>
        {canCreate && (
          <Link
            href="/admin/employees/new"
            className="bg-stone-900 text-white text-[11px] tracking-[0.3em] uppercase font-semibold px-8 py-3.5 rounded-lg hover:bg-amber-700 transition-colors"
          >
            Add Employee
          </Link>
        )}
      </div>

      {needsOwnProfile && <SetupOwnProfileBanner />}

      {/* GET form, no client component needed: the query lives in the URL
          (?q=...), shareable/bookmarkable, survives a refresh, same pattern
          as Admin -> Customers' own search. */}
      <form action="/admin/employees" method="get" className="max-w-sm">
        <label htmlFor="q" className="sr-only">Search employees</label>
        <input
          id="q"
          name="q"
          type="text"
          defaultValue={query}
          placeholder="Name, email, role, job title or ID…"
          className="w-full rounded-lg border border-stone-200 px-4 py-2.5 text-[14px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700"
        />
      </form>

      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[900px]">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                <th className="px-6 py-3.5">Employee</th>
                <th className="px-6 py-3.5">Role</th>
                <th className="px-6 py-3.5">Job Title</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Last Login</th>
                <th className="px-6 py-3.5">Created</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {employees.map((e) => (
                <tr key={e.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {e.user.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={e.user.image} alt="" className="w-9 h-9 rounded-full object-cover border border-stone-200" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center text-[12px] font-semibold text-stone-400">
                          {(e.user.name || e.user.email).slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <Link href={`/admin/employees/${e.id}`} className="text-[14px] font-medium text-stone-900 hover:text-amber-700">
                          {e.user.name || "N/A"}
                        </Link>
                        <p className="text-[12px] text-stone-400">{e.user.email}</p>
                        {e.employeeCode && <p className="text-[11px] font-mono text-stone-400">ID: {e.employeeCode}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-[13px] text-stone-700">{e.role.name}</td>
                  <td className="px-6 py-4 text-[13px] text-stone-600">{e.jobTitle || "N/A"}</td>
                  <td className="px-6 py-4">
                    <span className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full border ${STATUS_STYLE[e.status]}`}>
                      {e.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-[12px] text-stone-500">{fmtDateTime(e.lastLoginAt)}</td>
                  <td className="px-6 py-4 text-[12px] text-stone-500">{fmtDate(e.createdAt)}</td>
                  <td className="px-6 py-4">
                    <EmployeeRowActions
                      employeeId={e.id}
                      status={e.status}
                      roleSlug={e.role.slug}
                      canEdit={canEdit}
                      canChangeStatus={canChangeStatus}
                      canDelete={canDelete}
                    />
                  </td>
                </tr>
              ))}
              {employees.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center text-[14px] text-stone-400">
                    {query ? (
                      <>
                        No employees match &ldquo;{query}&rdquo;.{" "}
                        <Link href="/admin/employees" className="text-amber-700 hover:text-stone-900 font-semibold">
                          Clear search
                        </Link>
                      </>
                    ) : (
                      <>No employees yet. Click &ldquo;Add Employee&rdquo; to create the first one.</>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
