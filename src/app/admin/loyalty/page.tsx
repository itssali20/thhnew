import Link from "next/link";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { TIER_ORDER } from "@/lib/loyalty";
import VipBadge from "@/components/loyalty/VipBadge";
import RevokeStoreCreditButton from "@/components/admin/RevokeStoreCreditButton";

export const metadata = { title: "Loyalty, Admin" };

export default async function AdminLoyalty() {
  const [accounts, totals, storeCredits] = await Promise.all([
    db.loyaltyAccount.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { totalSpent: "desc" },
    }),
    db.loyaltyAccount.aggregate({
      _sum: { points: true, totalEarned: true },
      _count: true,
    }),
    db.storeCredit.findMany({
      include: { loyaltyAccount: { include: { user: { select: { id: true, name: true, email: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  ]);

  const tierCounts = accounts.reduce<Record<string, number>>((acc, a) => {
    acc[a.tier] = (acc[a.tier] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          Program
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          THH Rewards
        </h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Members", value: totals._count.toString() },
          { label: "Points Issued", value: (totals._sum.totalEarned ?? 0).toLocaleString() },
          { label: "Points Active", value: (totals._sum.points ?? 0).toLocaleString() },
          { label: "Elite Members", value: (tierCounts["ELITE"] ?? 0).toString() },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2">
              {s.label}
            </p>
            <p className="font-serif text-3xl font-light text-stone-900">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tier breakdown */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {TIER_ORDER.map((tier) => {
          const count = tierCounts[tier] ?? 0;
          const pct = totals._count > 0 ? Math.round((count / totals._count) * 100) : 0;
          return (
            <div key={tier} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <VipBadge tier={tier} size="sm" showMetal={false} />
                <span className="text-[12px] font-semibold text-stone-900">{pct}%</span>
              </div>
              <p className="font-serif text-3xl font-light text-stone-900 mb-2">{count}</p>
              <div className="h-1.5 bg-stone-100 rounded-full">
                <div
                  className="h-1.5 bg-amber-700 rounded-full"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Members table */}
      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-stone-100">
          <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800">
            All Members
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[720px]">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                <th className="px-6 py-3.5">Customer</th>
                <th className="px-6 py-3.5">Tier</th>
                <th className="px-6 py-3.5 text-right">Points</th>
                <th className="px-6 py-3.5 text-right">Total Earned</th>
                <th className="px-6 py-3.5 text-right">Lifetime Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {accounts.map((a) => {
                return (
                  <tr key={a.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-[14px] font-medium text-stone-900">
                        {a.user.name ?? "N/A"}
                      </p>
                      <p className="text-[12px] text-stone-400">{a.user.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <VipBadge tier={a.tier} size="sm" />
                    </td>
                    <td className="px-6 py-4 text-right text-[14px] font-semibold text-stone-900">
                      {a.points.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-[13px] text-stone-500">
                      {a.totalEarned.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-[14px] font-semibold text-amber-700">
                      {formatPrice(Number(a.totalSpent))}
                    </td>
                  </tr>
                );
              })}
              {accounts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-[14px] text-stone-400">
                    No loyalty members yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Store credit history, every grant across every customer, and who issued it */}
      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-stone-100">
          <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800">
            Store Credit History
          </h2>
          <p className="text-[12.5px] text-stone-400 mt-1">
            Every credit grant, most recent first, with who issued it.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-180">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                <th className="px-6 py-3.5">Customer</th>
                <th className="px-6 py-3.5 text-right">Amount</th>
                <th className="px-6 py-3.5 text-right">Remaining</th>
                <th className="px-6 py-3.5">Reason</th>
                <th className="px-6 py-3.5">Issued By</th>
                <th className="px-6 py-3.5 text-right">Date</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {storeCredits.map((c) => (
                <tr key={c.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <Link
                      href={`/admin/customers/${c.loyaltyAccount.user.id}`}
                      className="text-[14px] font-medium text-stone-900 hover:text-amber-700 transition-colors"
                    >
                      {c.loyaltyAccount.user.name ?? "N/A"}
                    </Link>
                    <p className="text-[12px] text-stone-400">{c.loyaltyAccount.user.email}</p>
                  </td>
                  <td className="px-6 py-4 text-right text-[14px] font-semibold text-stone-900">
                    {formatPrice(Number(c.amount))}
                  </td>
                  <td className="px-6 py-4 text-right text-[13px] text-stone-500">
                    {formatPrice(Number(c.remaining))}
                  </td>
                  <td className="px-6 py-4 text-[13px] text-stone-600 max-w-70 truncate">{c.reason}</td>
                  <td className="px-6 py-4 text-[13px] text-stone-600">
                    {c.issuedByName ?? "Unknown"}
                    {c.revokedAt && (
                      <p className="text-[11px] text-rose-600 mt-0.5">Revoked by {c.revokedByName ?? "Unknown"}</p>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right text-[12.5px] text-stone-400 whitespace-nowrap">
                    {c.createdAt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {!c.revokedAt && Number(c.remaining) > 0 && <RevokeStoreCreditButton storeCreditId={c.id} />}
                  </td>
                </tr>
              ))}
              {storeCredits.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-[14px] text-stone-400">
                    No store credit has been issued yet.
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
