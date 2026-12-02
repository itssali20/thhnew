import { db } from "@/lib/db";
import CouponCreateForm from "@/components/admin/CouponCreateForm";
import CouponRowActions from "@/components/admin/CouponRowActions";

export const metadata = { title: "Coupons, Admin" };

export default async function AdminCoupons() {
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  const now = new Date();

  return (
    <div>
      <div className="mb-10">
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          Manage
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Coupons <span className="text-stone-300 text-3xl">({coupons.length})</span>
        </h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[420px_1fr] gap-8 items-start">
        <CouponCreateForm />

        <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
          {coupons.length === 0 ? (
            <p className="text-[14px] font-light text-stone-400 p-10 text-center">
              No coupons yet. Create one to offer a discount at checkout.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[640px]">
                <thead className="bg-stone-50 border-b border-stone-100">
                  <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                    <th className="px-6 py-3.5">Code</th>
                    <th className="px-6 py-3.5">Discount</th>
                    <th className="px-6 py-3.5">Usage</th>
                    <th className="px-6 py-3.5">Expires</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {coupons.map((c) => {
                    const expired = c.expiresAt != null && c.expiresAt < now;
                    const maxedOut =
                      c.maxRedemptions != null &&
                      c.timesRedeemed >= c.maxRedemptions;
                    const live = c.active && !expired && !maxedOut;
                    return (
                      <tr key={c.id} className="hover:bg-stone-50 transition-colors">
                        <td className="px-6 py-4 text-[14px] font-semibold tracking-[0.06em] text-stone-900">
                          {c.code}
                        </td>
                        <td className="px-6 py-4 text-[14px] font-semibold text-amber-700">
                          {c.percentOff}%
                        </td>
                        <td className="px-6 py-4 text-[13px] text-stone-500">
                          {c.timesRedeemed}
                          {c.maxRedemptions != null ? ` / ${c.maxRedemptions}` : ""}
                        </td>
                        <td className="px-6 py-4 text-[13px] text-stone-500 whitespace-nowrap">
                          {c.expiresAt
                            ? c.expiresAt.toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })
                            : "N/A"}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] tracking-[0.1em] uppercase font-semibold ring-1 ${
                              live
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                : "bg-stone-100 text-stone-500 ring-stone-200"
                            }`}
                          >
                            {!c.active
                              ? "Disabled"
                              : expired
                                ? "Expired"
                                : maxedOut
                                  ? "Used up"
                                  : "Active"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <CouponRowActions couponId={c.id} active={c.active} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
