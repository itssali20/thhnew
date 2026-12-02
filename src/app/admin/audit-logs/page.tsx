import { db } from "@/lib/db";

export const metadata = { title: "Audit Logs, Admin" };

function fmt(d: Date) {
  return d.toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; module?: string }>;
}) {
  const { q, module } = await searchParams;
  const query = q?.trim() ?? "";

  const logs = await db.auditLog.findMany({
    where: {
      AND: [
        query
          ? {
              OR: [
                { employeeName: { contains: query, mode: "insensitive" } },
                { action: { contains: query, mode: "insensitive" } },
                { recordId: { contains: query, mode: "insensitive" } },
              ],
            }
          : {},
        module ? { module } : {},
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const modules = await db.auditLog.findMany({ distinct: ["module"], select: { module: true }, orderBy: { module: "asc" } });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Administration</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">Audit Logs</h1>
        <p className="text-[14px] text-stone-500 mt-2 max-w-xl">
          A permanent, append-only record of sensitive employee actions. Nobody can edit or delete these entries.
        </p>
      </div>

      <form method="GET" className="flex flex-wrap gap-3">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search by employee, action, or record ID…"
          className="flex-1 min-w-[240px] border border-stone-200 rounded-lg px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700"
        />
        <select name="module" defaultValue={module ?? ""} className="border border-stone-200 rounded-lg px-4 py-2.5 text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700">
          <option value="">All modules</option>
          {modules.map((m) => (
            <option key={m.module} value={m.module}>{m.module.replace(/_/g, " ")}</option>
          ))}
        </select>
        <button type="submit" className="bg-stone-900 hover:bg-stone-700 text-white text-[11px] tracking-[0.15em] uppercase font-semibold px-6 py-2.5 rounded-lg transition-colors">
          Filter
        </button>
      </form>

      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[900px]">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                <th className="px-6 py-3.5">Employee</th>
                <th className="px-6 py-3.5">Action</th>
                <th className="px-6 py-3.5">Module</th>
                <th className="px-6 py-3.5">Record</th>
                <th className="px-6 py-3.5">Date</th>
                <th className="px-6 py-3.5">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-stone-50 transition-colors align-top">
                  <td className="px-6 py-4 text-[13px] font-medium text-stone-900">{l.employeeName}</td>
                  <td className="px-6 py-4 text-[13px] text-stone-700">{l.action}</td>
                  <td className="px-6 py-4 text-[12px] text-stone-500">{l.module.replace(/_/g, " ")}</td>
                  <td className="px-6 py-4 text-[11px] font-mono text-stone-400">{l.recordId ?? "N/A"}</td>
                  <td className="px-6 py-4 text-[12px] text-stone-500 whitespace-nowrap">{fmt(l.createdAt)}</td>
                  <td className="px-6 py-4 text-[11px] font-mono text-stone-400">{l.ipAddress ?? "N/A"}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center text-[14px] text-stone-400">
                    No audit entries {query || module ? "matching your filter" : "yet"}.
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
