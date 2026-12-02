import Link from "next/link";
import type { ReactNode } from "react";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { getSalesOverview } from "@/lib/sales-report";
import {
  RevenueIcon,
  OrdersIcon,
  ProductsIcon,
  CustomersIcon,
  InquiriesIcon,
  DesignIcon,
  PromoIcon,
  BannerIcon,
} from "@/components/admin/icons";

export const metadata = { title: "Dashboard, Admin" };

const statusColors: Record<string, string> = {
  PENDING:       "bg-yellow-50 text-yellow-700 ring-yellow-200",
  PAID:          "bg-blue-50 text-blue-700 ring-blue-200",
  IN_PRODUCTION: "bg-purple-50 text-purple-700 ring-purple-200",
  SENT_TO_WAREHOUSE: "bg-blue-50 text-blue-700 ring-blue-200",
  DISPATCHED:    "bg-indigo-50 text-indigo-700 ring-indigo-200",
  DELIVERED:     "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED:     "bg-red-50 text-red-500 ring-red-200",
};

const LOW_STOCK_THRESHOLD = 10;

export default async function AdminDashboard() {
  const [
    orderCount,
    productCount,
    userCount,
    submissionCount,
    revenue,
    recentOrders,
    pendingOrders,
    designLeads,
    lowStock,
    salesOverview,
  ] = await Promise.all([
    db.order.count(),
    db.product.count(),
    db.user.count(),
    db.contactSubmission.count(),
    db.order.aggregate({
      _sum: { total: true },
      // Revenue = paid orders only. PENDING (unpaid/abandoned) and
      // CANCELLED don't count toward earnings.
      where: { status: { in: ["PAID", "SENT_TO_WAREHOUSE", "IN_PRODUCTION", "DISPATCHED", "DELIVERED"] } },
    }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { items: true },
    }),
    db.order.count({ where: { status: "PENDING" } }),
    db.designProject.count({ where: { leadEmail: { not: null } } }),
    db.product.findMany({
      where: { stock: { lt: LOW_STOCK_THRESHOLD } },
      orderBy: { stock: "asc" },
      take: 5,
      select: { id: true, name: true, stock: true },
    }),
    getSalesOverview("12m"),
  ]);

  const totalRevenue = Number(revenue._sum.total ?? 0);
  const avgOrder = orderCount > 0 ? totalRevenue / orderCount : 0;

  const stats: { label: string; value: string; icon: ReactNode; sub: string; href: string }[] = [
    {
      label: "Total Revenue",
      value: formatPrice(totalRevenue),
      icon: <RevenueIcon />,
      sub: `Avg ${formatPrice(avgOrder)} / order`,
      href: "/admin/orders",
    },
    {
      label: "Orders",
      value: String(orderCount),
      icon: <OrdersIcon />,
      sub: "All time",
      href: "/admin/orders",
    },
    {
      label: "Products",
      value: String(productCount),
      icon: <ProductsIcon />,
      sub: "In catalog",
      href: "/admin/products",
    },
    {
      label: "Customers",
      value: String(userCount),
      icon: <CustomersIcon />,
      sub: "Registered",
      href: "/admin/customers",
    },
    {
      label: "Inquiries",
      value: String(submissionCount),
      icon: <InquiriesIcon />,
      sub: "Contact forms",
      href: "/admin/submissions",
    },
  ];

  const alerts = [
    {
      label: "Orders awaiting action",
      value: pendingOrders,
      note: "Pending payment / review",
      href: "/admin/orders",
      icon: <OrdersIcon width={18} height={18} />,
      tone: pendingOrders > 0,
    },
    {
      label: "New design leads",
      value: designLeads,
      note: "From Design My Space",
      href: "/admin/designs",
      icon: <DesignIcon width={18} height={18} />,
      tone: designLeads > 0,
    },
    {
      label: "Low-stock products",
      value: lowStock.length,
      note: `Below ${LOW_STOCK_THRESHOLD} units`,
      href: "/admin/products",
      icon: <ProductsIcon width={18} height={18} />,
      tone: lowStock.length > 0,
    },
  ];

  const quickActions = [
    { label: "Add Product", href: "/admin/products/new", icon: <ProductsIcon width={18} height={18} /> },
    { label: "View Orders", href: "/admin/orders", icon: <OrdersIcon width={18} height={18} /> },
    { label: "New Coupon", href: "/admin/coupons", icon: <PromoIcon width={18} height={18} /> },
    { label: "Edit Banner", href: "/admin/banner", icon: <BannerIcon width={18} height={18} /> },
  ];

  return (
    <div>
      {/* Page header */}
      <div className="mb-10">
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2.5">
          Overview
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Dashboard
        </h1>
        <p className="mt-3 text-[14px] text-stone-500">
          A live snapshot of store performance and what needs your attention today.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="group admin-card p-6 transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(60,50,30,0.08)]"
          >
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4 group-hover:bg-amber-100 transition-colors">
              {s.icon}
            </div>
            <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-1.5">
              {s.label}
            </p>
            <p className="font-serif text-[32px] lg:text-[38px] leading-none font-light text-stone-900 mb-2">
              {s.value}
            </p>
            <p className="text-[12.5px] font-medium text-stone-400">{s.sub}</p>
          </Link>
        ))}
      </div>

      {/* Attention strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {alerts.map((a) => (
          <Link
            key={a.label}
            href={a.href}
            className="group admin-card p-5 flex items-center gap-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(60,50,30,0.08)]"
          >
            <span
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                a.tone ? "bg-amber-100 text-amber-700" : "bg-stone-100 text-stone-400"
              }`}
            >
              {a.icon}
            </span>
            <div className="min-w-0">
              <p className="font-serif text-[28px] leading-none font-light text-stone-900">{a.value}</p>
              <p className="text-[13px] font-semibold text-stone-700 mt-1 truncate">{a.label}</p>
              <p className="text-[11.5px] text-stone-400">{a.note}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="admin-card p-5 mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[12px] tracking-[0.2em] uppercase font-semibold text-stone-500">
            Quick Actions
          </h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map((q) => (
            <Link
              key={q.label}
              href={q.href}
              className="group flex items-center gap-3 rounded-xl border border-[#e6ded0] bg-[#faf7f0] px-4 py-3.5 text-[13.5px] font-semibold text-stone-700 hover:border-amber-300 hover:bg-amber-50 transition-colors"
            >
              <span className="text-amber-700">{q.icon}</span>
              {q.label}
              <span className="ml-auto text-stone-300 group-hover:text-amber-700 transition-colors" aria-hidden>→</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Monthly sales summary, full report lives on its own page */}
      <Link
        href="/admin/sales"
        className="group admin-card p-6 mb-6 flex flex-wrap items-center justify-between gap-6 hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(60,50,30,0.08)] transition-all"
      >
        <div>
          <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800 mb-1">
            Monthly Sales
          </h2>
          <p className="text-[12.5px] text-stone-400">
            Last 12 months · {salesOverview.bestMonth ? `Best: ${salesOverview.bestMonth.shortLabel} (${formatPrice(salesOverview.bestMonth.revenue)})` : "No completed months yet"}
          </p>
        </div>
        <div className="flex items-center gap-8">
          <div className="text-right">
            <p className="text-[10px] tracking-widest uppercase font-medium text-stone-400 mb-1">Revenue</p>
            <p className="font-serif text-2xl font-light text-stone-900">{formatPrice(salesOverview.totalRevenue)}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] tracking-widest uppercase font-medium text-stone-400 mb-1">Vs. Prior Month</p>
            <p
              className={`font-serif text-2xl font-light ${
                salesOverview.momGrowthPercent === null
                  ? "text-stone-900"
                  : salesOverview.momGrowthPercent >= 0
                  ? "text-emerald-700"
                  : "text-rose-600"
              }`}
            >
              {salesOverview.momGrowthPercent === null
                ? "—"
                : `${salesOverview.momGrowthPercent >= 0 ? "+" : ""}${salesOverview.momGrowthPercent}%`}
            </p>
          </div>
          <span className="text-[13px] tracking-[0.12em] uppercase font-semibold text-amber-700 group-hover:text-stone-900 transition-colors whitespace-nowrap">
            Full Report →
          </span>
        </div>
      </Link>

      <div className="grid grid-cols-1 xl:grid-cols-[2fr_1fr] gap-6">
        {/* Recent orders */}
        <div className="admin-card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5 border-b border-[#efe7d9]">
            <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800">
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="text-[13px] tracking-[0.12em] uppercase font-semibold text-amber-700 hover:text-stone-900 transition-colors"
            >
              View All →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-[15px] font-normal text-stone-400 p-10 text-center">
              No orders yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#faf7f0] border-b border-[#efe7d9]">
                  <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                    <th className="px-6 py-4">Order</th>
                    <th className="px-6 py-4">Customer</th>
                    <th className="px-6 py-4">Items</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe7d9]">
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#faf7f0] transition-colors">
                      <td className="px-6 py-4">
                        <Link
                          href={`/order/${o.orderNumber}`}
                          className="text-[14px] font-semibold text-stone-900 hover:text-amber-700 transition-colors"
                        >
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-[14px] text-stone-600">{o.email}</td>
                      <td className="px-6 py-4 text-[14px] text-stone-600">{o.items.length}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] tracking-widest uppercase font-semibold ring-1 ${statusColors[o.status] ?? "bg-stone-100 text-stone-600 ring-stone-200"}`}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-[15px] font-semibold text-stone-900">
                        {formatPrice(Number(o.total))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low stock panel */}
        <div className="admin-card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5 border-b border-[#efe7d9]">
            <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800">
              Low Stock
            </h2>
            <Link
              href="/admin/products"
              className="text-[13px] tracking-[0.12em] uppercase font-semibold text-amber-700 hover:text-stone-900 transition-colors"
            >
              Manage →
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-[14px] text-stone-400">All products are well stocked.</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#efe7d9]">
              {lowStock.map((p) => (
                <li key={p.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <Link
                    href={`/admin/products/${p.id}`}
                    className="text-[13.5px] font-medium text-stone-700 hover:text-amber-700 transition-colors truncate"
                  >
                    {p.name}
                  </Link>
                  <span
                    className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ring-1 ${
                      p.stock === 0
                        ? "bg-red-50 text-red-600 ring-red-200"
                        : "bg-amber-50 text-amber-700 ring-amber-200"
                    }`}
                  >
                    {p.stock === 0 ? "Out of stock" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
