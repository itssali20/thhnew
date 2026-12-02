import Link from "next/link";
import { db } from "@/lib/db";
import { formatPrice, customerCode, customerCodeMatches } from "@/lib/utils";

export const metadata = { title: "Customers, Admin" };

interface Props {
  searchParams: Promise<{ q?: string }>;
}

export default async function AdminCustomers({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();

  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      orders: { select: { total: true, status: true } },
    },
  });

  // Name/email match server-side via `contains`; account number is a
  // computed display value (see customerCode in lib/utils.ts), never a
  // stored column, so it can only be matched by re-deriving it per row
  // rather than a DB query. The full list is small enough that filtering
  // in memory here is simpler than round-tripping the query.
  const filtered = query
    ? users.filter((u) => {
        const q2 = query.toLowerCase();
        return (
          (u.name ?? "").toLowerCase().includes(q2) ||
          u.email.toLowerCase().includes(q2) ||
          (u.phone ?? "").toLowerCase().includes(q2) ||
          customerCodeMatches(u.id, query)
        );
      })
    : users;

  return (
    <div>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
            Manage
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
            Customers{" "}
            <span className="text-stone-300 text-3xl">
              ({filtered.length}{query ? ` of ${users.length}` : ""})
            </span>
          </h1>
        </div>

        {/* GET form, no client component needed: the query lives in the URL
            (?q=...), so a search is shareable/bookmarkable and survives a
            refresh, same pattern as /collections's own filters. */}
        <form action="/admin/customers" method="get" className="w-full max-w-xs">
          <label htmlFor="q" className="sr-only">Search customers</label>
          <input
            id="q"
            name="q"
            type="text"
            defaultValue={query}
            placeholder="Name, email, phone or account #…"
            className="w-full rounded-lg border border-stone-200 px-4 py-2.5 text-[14px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700"
          />
        </form>
      </div>

      {query && filtered.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl shadow-sm p-12 text-center">
          <p className="text-[14px] text-stone-500">
            No customers match &ldquo;{query}&rdquo;.
          </p>
          <Link
            href="/admin/customers"
            className="mt-3 inline-block text-[11px] tracking-[0.15em] uppercase font-semibold text-amber-700 hover:text-stone-900 transition-colors"
          >
            Clear search
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-170">
              <thead className="bg-stone-50 border-b border-stone-100">
                <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                  <th className="px-6 py-3.5">Name</th>
                  <th className="px-6 py-3.5">Account #</th>
                  <th className="px-6 py-3.5">Email</th>
                  <th className="px-6 py-3.5">Phone</th>
                  <th className="px-6 py-3.5">Role</th>
                  <th className="px-6 py-3.5 text-right">Orders</th>
                  <th className="px-6 py-3.5 text-right">Spent</th>
                  <th className="px-6 py-3.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((u) => {
                  const spent = u.orders
                    .filter((o) => o.status !== "CANCELLED")
                    .reduce((sum, o) => sum + Number(o.total), 0);
                  return (
                    <tr key={u.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-6 py-4 text-[14px] font-medium text-stone-900">
                        <span className="inline-flex items-center gap-2">
                          {u.name ?? "N/A"}
                          {u.blocked && (
                            <span className="text-[9px] tracking-widest uppercase font-semibold text-white bg-red-600 px-2 py-0.5 rounded-full">
                              Blocked
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[12px] font-mono text-stone-500">
                        {customerCode(u.id)}
                      </td>
                      <td className="px-6 py-4 text-[13px] text-stone-500">{u.email}</td>
                      <td className="px-6 py-4 text-[13px] text-stone-500">{u.phone ?? "N/A"}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] tracking-widest uppercase font-semibold ring-1 ${
                            u.role === "ADMIN"
                              ? "bg-amber-50 text-amber-700 ring-amber-200"
                              : "bg-stone-100 text-stone-500 ring-stone-200"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-[13px] text-stone-500">
                        {u.orders.length}
                      </td>
                      <td className="px-6 py-4 text-right text-[14px] font-semibold text-stone-900">
                        {formatPrice(spent)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          href={`/admin/customers/${u.id}`}
                          className="text-[11px] tracking-[0.15em] uppercase font-semibold text-amber-700 hover:text-stone-900 transition-colors"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
