import Link from "next/link";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { RETURN_STATUS_META, RESOLUTION_LABEL, REASON_LABEL } from "@/lib/returns";

export const metadata = { title: "Returns, Admin" };

const TONE: Record<string, string> = {
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  purple: "bg-purple-50 text-purple-700 ring-purple-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  red: "bg-red-50 text-red-500 ring-red-200",
  stone: "bg-stone-100 text-stone-500 ring-stone-200",
};

export default async function AdminReturnsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const returns = await db.returnRequest.findMany({
    where: query
      ? {
          OR: [
            { returnNumber: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { order: { orderNumber: { contains: query, mode: "insensitive" } } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    include: { items: true, order: { select: { orderNumber: true, fullName: true } } },
    take: 100,
  });

  const [total, actionNeeded] = await Promise.all([
    db.returnRequest.count(),
    db.returnRequest.count({ where: { status: { in: ["REQUESTED", "RECEIVED", "INSPECTING"] } } }),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Manage</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Returns <span className="text-stone-300 text-3xl">({total})</span>
        </h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Returns", value: total.toString() },
          { label: "Action Needed", value: actionNeeded.toString() },
          { label: "Showing", value: returns.length.toString() },
          { label: "Search", value: query ? `"${query}"` : "All" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2">{s.label}</p>
            <p className="font-serif text-3xl font-light text-stone-900 truncate">{s.value}</p>
          </div>
        ))}
      </div>

      <form method="GET" className="flex gap-3">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search by return ID, order number or email…"
          className="flex-1 border border-stone-200 rounded-lg px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700"
        />
        <button type="submit" className="bg-stone-900 hover:bg-stone-700 text-white text-[11px] tracking-[0.15em] uppercase font-semibold px-6 py-2.5 rounded-lg transition-colors">
          Search
        </button>
        {query && (
          <a href="/admin/returns" className="border border-stone-200 hover:bg-stone-50 text-stone-600 text-[11px] tracking-[0.15em] uppercase font-semibold px-5 py-2.5 rounded-lg transition-colors inline-flex items-center">
            Clear
          </a>
        )}
      </form>

      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[880px]">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                <th className="px-6 py-3.5">Return</th>
                <th className="px-6 py-3.5">Order</th>
                <th className="px-6 py-3.5">Customer</th>
                <th className="px-6 py-3.5">Reason</th>
                <th className="px-6 py-3.5">Resolution</th>
                <th className="px-6 py-3.5 text-right">Value</th>
                <th className="px-6 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {returns.map((r) => {
                const meta = RETURN_STATUS_META[r.status];
                return (
                  <tr key={r.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-6 py-4">
                      <Link href={`/admin/returns/${r.id}`} className="text-[13px] font-semibold text-stone-900 hover:text-amber-700 transition-colors">
                        {r.returnNumber}
                      </Link>
                      <p className="text-[11px] text-stone-400">{r.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                    </td>
                    <td className="px-6 py-4 text-[13px] text-stone-500">{r.order.orderNumber}</td>
                    <td className="px-6 py-4">
                      <p className="text-[13px] text-stone-700">{r.order.fullName}</p>
                      <p className="text-[11px] text-stone-400">{r.email}</p>
                    </td>
                    <td className="px-6 py-4 text-[13px] text-stone-500">{REASON_LABEL[r.reason]}</td>
                    <td className="px-6 py-4 text-[13px] text-stone-500">{RESOLUTION_LABEL[r.resolution]}</td>
                    <td className="px-6 py-4 text-right text-[13px] font-semibold text-stone-900">
                      {r.refundAmount != null ? formatPrice(Number(r.refundAmount)) : "N/A"}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full ring-1 ${TONE[meta.tone]}`}>
                        {meta.label.split(",")[0].trim()}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {returns.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-[14px] text-stone-400">
                    {query ? `No returns matching "${query}".` : "No returns yet."}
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
