import Link from "next/link";
import { db } from "@/lib/db";
import { TRADE_TYPE_LABEL, TIER_LABEL } from "@/lib/trade-constants";
import TradeReviewControls from "@/components/admin/TradeReviewControls";

export const metadata = { title: "THH Trade, Admin" };

const statusColors: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  APPROVED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-600",
};

export default async function AdminTradePage() {
  const accounts = await db.tradeAccount.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  const pending = accounts.filter((a) => a.status === "PENDING").length;
  const approved = accounts.filter((a) => a.status === "APPROVED").length;
  const publicCount = accounts.filter((a) => a.isPublic).length;

  const stats = [
    { label: "Applications", value: accounts.length },
    { label: "Pending Review", value: pending },
    { label: "Approved Members", value: approved },
    { label: "In Directory", value: publicCount },
  ];

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          THH Trade & Designer Community
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Trade Members
        </h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2">{s.label}</p>
            <p className="font-serif text-3xl font-light text-stone-900">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-stone-100">
          <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800">Applications</h2>
        </div>

        {accounts.length === 0 ? (
          <p className="text-[14px] text-stone-400 p-10 text-center">No trade applications yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[900px]">
              <thead className="bg-stone-50 border-b border-stone-100">
                <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                  <th className="px-6 py-3.5">Company</th>
                  <th className="px-6 py-3.5">Type</th>
                  <th className="px-6 py-3.5">Contact</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {accounts.map((a) => (
                  <tr key={a.id} className="hover:bg-stone-50/60 transition-colors align-top">
                    <td className="px-6 py-4">
                      <p className="text-[14px] font-medium text-stone-900">{a.companyName}</p>
                      {a.location && <p className="text-[12px] text-stone-400">{a.location}</p>}
                      {a.website && (
                        <a href={a.website} target="_blank" rel="noopener noreferrer" className="text-[12px] text-amber-700 hover:underline">
                          {a.website.replace(/^https?:\/\//, "")}
                        </a>
                      )}
                      {a.license && <p className="text-[11px] text-stone-400 mt-1">Lic: {a.license}</p>}
                    </td>
                    <td className="px-6 py-4 text-[13px] text-stone-600">{TRADE_TYPE_LABEL[a.type]}</td>
                    <td className="px-6 py-4">
                      <p className="text-[13px] text-stone-700">{a.user?.name ?? "N/A"}</p>
                      <a href={`mailto:${a.user?.email}`} className="text-[12px] text-amber-700 hover:underline">
                        {a.user?.email}
                      </a>
                      {a.phone && <p className="text-[12px] text-stone-400">{a.phone}</p>}
                      {a.isPublic && (
                        <Link href={`/designers/${a.userId}`} className="block text-[11px] text-stone-400 hover:text-amber-700 mt-1">
                          View public profile →
                        </Link>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full ${statusColors[a.status]}`}>
                        {a.status}
                      </span>
                      {a.status === "APPROVED" && (
                        <p className="mt-1.5 text-[12px] text-stone-500">
                          {a.tier ? TIER_LABEL[a.tier] : "Member"} · {a.discountPercent}% off
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 w-72">
                      <TradeReviewControls
                        accountId={a.id}
                        userId={a.userId}
                        initialStatus={a.status}
                        initialTier={a.tier}
                        initialPublic={a.isPublic}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
