import { db } from "@/lib/db";
import type { WarrantyStatus } from "@prisma/client";

export const metadata = { title: "Warranty, Admin" };

const STATUS_STYLES: Record<WarrantyStatus, string> = {
  ACTIVE:  "bg-emerald-50 text-emerald-700 border-emerald-200",
  EXPIRED: "bg-stone-100 text-stone-500 border-stone-200",
  CLAIMED: "bg-amber-50 text-amber-700 border-amber-200",
};

export default async function AdminWarrantyPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const registrations = await db.warrantyRegistration.findMany({
    where: query
      ? {
          OR: [
            { firstName:    { contains: query, mode: "insensitive" } },
            { lastName:     { contains: query, mode: "insensitive" } },
            { email:        { contains: query, mode: "insensitive" } },
            { orderNumber:  { contains: query, mode: "insensitive" } },
            { productName:  { contains: query, mode: "insensitive" } },
            { sku:          { contains: query, mode: "insensitive" } },
            { serialNumber: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { registeredAt: "desc" },
    take: 100,
    include: { user: { select: { id: true, name: true } } },
  });

  const total  = await db.warrantyRegistration.count();
  const active = await db.warrantyRegistration.count({ where: { status: "ACTIVE" } });
  const linked = await db.warrantyRegistration.count({ where: { userId: { not: null } } });

  return (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          Registration
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Warranty Registry
        </h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Registrations", value: total.toString() },
          { label: "Active Warranties",   value: active.toString() },
          { label: "Linked to Account",   value: `${linked} / ${total}` },
          { label: "Showing",             value: registrations.length.toString() },
          { label: "Search",              value: query ? `"${query}"` : "All" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2">
              {s.label}
            </p>
            <p className="font-serif text-3xl font-light text-stone-900 truncate">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <form method="GET" className="flex gap-3">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search by name, email, order number or product…"
          className="flex-1 border border-stone-200 rounded-lg px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700"
        />
        <button
          type="submit"
          className="bg-stone-900 hover:bg-stone-700 text-white text-[11px] tracking-[0.15em] uppercase font-semibold px-6 py-2.5 rounded-lg transition-colors"
        >
          Search
        </button>
        {query && (
          <a
            href="/admin/warranty"
            className="border border-stone-200 hover:bg-stone-50 text-stone-600 text-[11px] tracking-[0.15em] uppercase font-semibold px-5 py-2.5 rounded-lg transition-colors inline-flex items-center"
          >
            Clear
          </a>
        )}
      </form>

      {/* Table */}
      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-stone-100 flex items-center justify-between">
          <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800">
            Registrations
          </h2>
          <span className="text-[12px] text-stone-400">{registrations.length} result{registrations.length !== 1 ? "s" : ""}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[840px]">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                <th className="px-6 py-3.5">Customer</th>
                <th className="px-6 py-3.5">Account</th>
                <th className="px-6 py-3.5">Product</th>
                <th className="px-6 py-3.5">Order #</th>
                <th className="px-6 py-3.5">Purchase Date</th>
                <th className="px-6 py-3.5">Registered</th>
                <th className="px-6 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {registrations.map((r) => (
                <tr key={r.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="text-[14px] font-medium text-stone-900">
                      {r.firstName} {r.lastName}
                    </p>
                    <p className="text-[12px] text-stone-400">{r.email}</p>
                    {r.phone && (
                      <p className="text-[11px] text-stone-400">{r.phone}</p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {r.user ? (
                      <a
                        href={`/admin/customers/${r.user.id}`}
                        className="text-[11px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors inline-block"
                      >
                        Linked{r.user.name ? ` · ${r.user.name}` : ""}
                      </a>
                    ) : (
                      <span className="text-[11px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full bg-stone-100 text-stone-500">
                        Guest
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-[13px] text-stone-700 max-w-[180px] truncate">{r.productName}</p>
                    {r.sku && <p className="text-[11px] font-mono text-stone-400">SKU: {r.sku}</p>}
                    {r.serialNumber && <p className="text-[11px] text-stone-400">S/N: {r.serialNumber}</p>}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-[12px] font-mono font-medium text-amber-700">
                      {r.orderNumber}
                    </span>
                    {r.placeOfPurchase && (
                      <p className="text-[11px] text-stone-400 max-w-[160px] truncate">{r.placeOfPurchase}</p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-[13px] text-stone-600">
                      {r.purchaseDate.toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-[12px] text-stone-500">
                      {r.registeredAt.toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full border ${STATUS_STYLES[r.status]}`}
                    >
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
              {registrations.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-[14px] text-stone-400">
                    {query ? `No registrations matching "${query}".` : "No warranty registrations yet."}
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
