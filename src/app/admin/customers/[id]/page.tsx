import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice, customerCode } from "@/lib/utils";
import { getLoyaltySummary } from "@/lib/loyalty";
import { TIER_META } from "@/lib/loyalty-constants";
import RefundOrderButton from "@/components/admin/RefundOrderButton";
import CustomerBlockControl from "@/components/admin/CustomerBlockControl";
import AdminCreditControl from "@/components/admin/AdminCreditControl";
import RevokeStoreCreditButton from "@/components/admin/RevokeStoreCreditButton";

export const metadata = { title: "Customer, Admin" };

const statusColors: Record<string, string> = {
  PENDING:       "bg-yellow-50 text-yellow-700",
  PAID:          "bg-blue-50 text-blue-700",
  IN_PRODUCTION: "bg-purple-50 text-purple-700",
  SENT_TO_WAREHOUSE: "bg-blue-50 text-blue-700",
  DISPATCHED:    "bg-indigo-50 text-indigo-700",
  DELIVERED:     "bg-emerald-50 text-emerald-700",
  CANCELLED:     "bg-red-50 text-red-500",
  REFUNDED:      "bg-rose-50 text-rose-600",
};

const warrantyColors: Record<string, string> = {
  ACTIVE:  "bg-emerald-50 text-emerald-700 border-emerald-200",
  EXPIRED: "bg-stone-100 text-stone-500 border-stone-200",
  CLAIMED: "bg-amber-50 text-amber-700 border-amber-200",
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function AdminCustomerDetail({ params }: Props) {
  const { id } = await params;

  const user = await db.user.findUnique({
    where: { id },
    include: {
      orders: { orderBy: { createdAt: "desc" }, include: { items: true } },
      addresses: true,
    },
  });

  if (!user) notFound();

  const [loyalty, warranties] = await Promise.all([
    getLoyaltySummary(user.id),
    db.warrantyRegistration.findMany({
      where: { email: { equals: user.email, mode: "insensitive" } },
      orderBy: { registeredAt: "desc" },
    }),
  ]);

  const lifetimeSpent = user.orders
    .filter((o) => o.status !== "CANCELLED" && o.status !== "REFUNDED")
    .reduce((sum, o) => sum + Number(o.total), 0);

  return (
    <div>
      <Link
        href="/admin/customers"
        className="text-[11px] tracking-[0.2em] uppercase font-medium text-stone-400 hover:text-stone-900 transition-colors"
      >
        ← Customers
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-6 mt-5 mb-10 pb-8 border-b border-stone-200">
        <div>
          <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900 flex items-center gap-3">
            {user.name ?? "Customer"}
            {user.blocked && (
              <span className="align-middle text-[12px] tracking-widest uppercase font-semibold text-white bg-red-600 px-3 py-1 rounded-full">
                Blocked
              </span>
            )}
          </h1>
          <p className="text-[14px] text-stone-500 mt-2">{user.email}</p>
          {/* Same THH-XXXXXXXX code the customer sees on their own Account
              page (see customerCode in lib/utils.ts), deterministically
              derived from user.id, never a separately stored value, so it
              can never drift out of sync with what the customer has. */}
          <p className="mt-1.5 inline-flex items-center gap-2 text-[12px] font-mono text-stone-400">
            <span className="text-[10px] tracking-widest uppercase font-sans text-stone-400">Account #</span>
            {customerCode(user.id)}
          </p>
        </div>
        <div className="flex gap-10">
          <div className="text-right">
            <p className="text-[10px] tracking-widest uppercase font-medium text-stone-400 mb-1">Orders</p>
            <p className="font-serif text-3xl font-light text-stone-900">{user.orders.length}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] tracking-widest uppercase font-medium text-stone-400 mb-1">Lifetime Spend</p>
            <p className="font-serif text-3xl font-light text-amber-700">{formatPrice(lifetimeSpent)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-12">
        {/* Profile + addresses */}
        <div className="space-y-8">
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-[11px] tracking-[0.3em] uppercase font-semibold text-stone-400 mb-5">Profile</h2>
            <dl className="space-y-4">
              <Field label="Email" value={user.email} />
              <Field label="Phone" value={user.phone ?? "N/A"} />
              <Field
                label="Date of Birth"
                value={
                  user.dateOfBirth
                    ? user.dateOfBirth.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
                    : "Not provided"
                }
              />
              <Field label="Role" value={user.role} />
              <Field
                label="Joined"
                value={user.createdAt.toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              />
              <Field label="User ID" value={user.id} mono />
            </dl>
          </div>

          <CustomerBlockControl
            userId={user.id}
            blocked={user.blocked}
            blockedReason={user.blockedReason}
            blockedAt={user.blockedAt?.toISOString() ?? null}
          />

          {/* Rewards */}
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-[11px] tracking-[0.3em] uppercase font-semibold text-stone-400 mb-5">Rewards</h2>
            <div className="mb-5">
              <AdminCreditControl userId={user.id} />
            </div>
            {loyalty ? (
              <>
                <div className="grid grid-cols-2 gap-4 mb-5">
                  <div className="bg-amber-50/60 border border-amber-100 rounded-lg p-4">
                    <p className="text-[10px] tracking-widest uppercase font-medium text-amber-700/70 mb-1">Points</p>
                    <p className="font-serif text-3xl font-light text-stone-900">{loyalty.points.toLocaleString()}</p>
                  </div>
                  <div className="bg-emerald-50/60 border border-emerald-100 rounded-lg p-4">
                    <p className="text-[10px] tracking-widest uppercase font-medium text-emerald-700/70 mb-1">Store Credit</p>
                    <p className="font-serif text-3xl font-light text-emerald-700">{formatPrice(loyalty.storeCredit)}</p>
                  </div>
                </div>
                <dl className="space-y-4">
                  <Field label="Tier" value={TIER_META[loyalty.tier].label} />
                  <Field label="Lifetime Points Earned" value={loyalty.totalEarned.toLocaleString()} />
                </dl>

                {loyalty.transactions.length > 0 && (
                  <div className="mt-6 pt-5 border-t border-stone-100">
                    <p className="text-[10px] tracking-widest uppercase font-medium text-stone-400 mb-3">Recent Activity</p>
                    <ul className="space-y-2.5">
                      {loyalty.transactions.map((t) => (
                        <li key={t.id} className="flex items-center justify-between gap-3">
                          <span className="text-[12px] text-stone-600 truncate">{t.description}</span>
                          <span
                            className={`text-[12px] font-semibold whitespace-nowrap ${
                              t.points > 0 ? "text-emerald-600" : t.points < 0 ? "text-rose-500" : "text-stone-400"
                            }`}
                          >
                            {t.points > 0 ? `+${t.points}` : t.points}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {loyalty.storeCredits.length > 0 && (
                  <div className="mt-6 pt-5 border-t border-stone-100">
                    <p className="text-[10px] tracking-widest uppercase font-medium text-stone-400 mb-3">Store Credit History</p>
                    <ul className="space-y-3">
                      {loyalty.storeCredits.map((c) => (
                        <li key={c.id} className="text-[12px]">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-stone-700 font-medium truncate">{c.reason}</span>
                            <span className="text-emerald-700 font-semibold whitespace-nowrap">
                              +{formatPrice(Number(c.amount))}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3 mt-0.5">
                            <p className="text-stone-400">
                              Issued by {c.issuedByName ?? "Unknown"} ·{" "}
                              {c.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                              {c.revokedAt
                                ? ` · Revoked by ${c.revokedByName ?? "Unknown"}`
                                : Number(c.remaining) <= 0 && Number(c.amount) > 0
                                ? " · Fully used"
                                : ""}
                            </p>
                            {!c.revokedAt && Number(c.remaining) > 0 && (
                              <RevokeStoreCreditButton storeCreditId={c.id} />
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[13px] text-stone-400">No loyalty account yet, created on first earned purchase.</p>
            )}
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-[11px] tracking-[0.3em] uppercase font-semibold text-stone-400 mb-5">Addresses</h2>
            {user.addresses.length === 0 ? (
              <p className="text-[13px] text-stone-400">No address on file yet.</p>
            ) : (
              user.addresses.map((a) => (
                <div key={a.id} className="text-[13px] text-stone-600 leading-relaxed mb-4 last:mb-0">
                  {a.isDefault && (
                    <span className="inline-block mb-1.5 text-[10px] tracking-widest uppercase font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                      Default
                    </span>
                  )}
                  <p>
                    {a.fullName}<br />
                    {a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />
                    {a.city}{a.state ? `, ${a.state}` : ""} {a.postalCode}, {a.country}
                    {a.phone && <><br />{a.phone}</>}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Orders + purchases */}
        <div>
          <h2 className="text-[11px] tracking-[0.3em] uppercase font-semibold text-stone-400 mb-5">
            Order History &amp; Purchases
          </h2>

          {user.orders.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
              <p className="text-[14px] text-stone-400">This customer hasn&apos;t placed any orders.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {user.orders.map((order) => (
                <div key={order.id} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-stone-100">
                    <div>
                      <Link
                        href={`/order/${order.orderNumber}`}
                        className="text-[14px] font-semibold text-stone-900 hover:text-amber-700 transition-colors"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="text-[12px] text-stone-400 mt-1">
                        {order.createdAt.toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-block text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full ${statusColors[order.status] ?? "bg-stone-100 text-stone-600"}`}
                      >
                        {order.status}
                      </span>
                      <p className="text-[15px] font-semibold text-stone-900 mt-1.5">
                        {formatPrice(Number(order.total))}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3">
                        <div className="relative w-10 h-10 bg-stone-100 rounded-lg shrink-0 overflow-hidden">
                          <Image src={item.image} alt={item.name} fill className="object-cover" sizes="40px" />
                        </div>
                        <span className="flex-1 text-[13px] text-stone-600">
                          {item.name}{item.finish ? ` · ${item.finish}` : ""}
                        </span>
                        <span className="text-[12px] text-stone-400">×{item.quantity}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-3 mt-4 pt-4 border-t border-stone-100">
                    {Number(order.storeCreditUsed) > 0 ? (
                      <span className="text-[12px] text-stone-400">
                        Store credit applied:{" "}
                        <span className="text-emerald-600 font-medium">
                          −{formatPrice(Number(order.storeCreditUsed))}
                        </span>
                      </span>
                    ) : (
                      <span />
                    )}
                    <RefundOrderButton
                      orderId={order.id}
                      refunded={order.status === "REFUNDED"}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Warranties */}
          <h2 className="text-[11px] tracking-[0.3em] uppercase font-semibold text-stone-400 mt-12 mb-5">
            Warranty Registrations
          </h2>
          {warranties.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-8 text-center">
              <p className="text-[13px] text-stone-400">No warranties registered for this customer.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {warranties.map((w) => (
                <div
                  key={w.id}
                  className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-stone-900 truncate">{w.productName}</p>
                    <p className="text-[12px] text-stone-400 mt-1">
                      Order{" "}
                      <span className="font-mono text-amber-700">{w.orderNumber}</span>
                      {" · Purchased "}
                      {w.purchaseDate.toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full border ${warrantyColors[w.status] ?? "bg-stone-100 text-stone-600 border-stone-200"}`}
                  >
                    {w.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[10px] tracking-widest uppercase font-medium text-stone-400 mb-1">{label}</dt>
      <dd className={`text-[14px] text-stone-900 ${mono ? "font-mono text-[11px] break-all" : ""}`}>{value}</dd>
    </div>
  );
}
