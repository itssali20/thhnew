import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import {
  getSalesOverview,
  getTopProducts,
  getRevenueByCategory,
  RANGE_OPTIONS,
  isSalesRange,
  type SalesRange,
} from "@/lib/sales-report";
import MonthlySalesChart from "@/components/admin/MonthlySalesChart";
import MonthlyOrdersChart from "@/components/admin/MonthlyOrdersChart";

export const metadata = { title: "Monthly Sales, Admin" };

interface Props {
  searchParams: Promise<{ range?: string }>;
}

export default async function AdminSalesPage({ searchParams }: Props) {
  const { range: rawRange } = await searchParams;
  const range: SalesRange = rawRange && isSalesRange(rawRange) ? rawRange : "12m";

  const [overview, topProducts, categoryRevenue] = await Promise.all([
    getSalesOverview(range),
    getTopProducts(range),
    getRevenueByCategory(range),
  ]);

  const kpis: { label: string; value: string; sub?: string; tone?: "up" | "down" | "neutral" }[] = [
    { label: "Total Revenue", value: formatPrice(overview.totalRevenue), sub: overview.rangeLabel },
    { label: "Total Orders", value: overview.totalOrders.toLocaleString(), sub: overview.rangeLabel },
    { label: "Avg. Order Value", value: formatPrice(overview.avgOrderValue) },
    {
      label: "Vs. Prior Month",
      value: overview.momGrowthPercent === null ? "—" : `${overview.momGrowthPercent >= 0 ? "+" : ""}${overview.momGrowthPercent}%`,
      sub: "Latest completed month",
      tone: overview.momGrowthPercent === null ? "neutral" : overview.momGrowthPercent >= 0 ? "up" : "down",
    },
    {
      label: "Best Month",
      value: overview.bestMonth ? overview.bestMonth.shortLabel : "—",
      sub: overview.bestMonth ? formatPrice(overview.bestMonth.revenue) : undefined,
    },
    {
      label: "Lowest Month",
      value: overview.worstMonth ? overview.worstMonth.shortLabel : "—",
      sub: overview.worstMonth ? formatPrice(overview.worstMonth.revenue) : undefined,
    },
  ];

  const maxCategoryRevenue = Math.max(1, ...categoryRevenue.map((c) => c.revenue));
  const maxProductRevenue = Math.max(1, ...topProducts.map((p) => p.revenue));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
            Revenue
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
            Monthly Sales
          </h1>
          <p className="mt-3 text-[14px] text-stone-500">
            Month-by-month performance, so you can see exactly which months carried the store and which fell short.
          </p>
        </div>
        <a
          href={`/admin/sales/export?range=${range}`}
          className="shrink-0 inline-flex items-center gap-2 rounded-xl border border-[#e6ded0] bg-[#faf7f0] px-4 py-2.5 text-[12.5px] font-semibold text-stone-700 hover:border-amber-300 hover:bg-amber-50 transition-colors"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v12m0 0-4-4m4 4 4-4M4 19h16" />
          </svg>
          Export CSV
        </a>
      </div>

      {/* Range selector */}
      <div className="flex flex-wrap gap-2">
        {RANGE_OPTIONS.map((opt) => (
          <Link
            key={opt.value}
            href={`/admin/sales?range=${opt.value}`}
            className={`text-[11.5px] tracking-[0.08em] uppercase font-semibold px-4 py-2 rounded-full border transition-colors ${
              range === opt.value
                ? "bg-stone-900 border-stone-900 text-white"
                : "border-[#e6ded0] text-stone-600 hover:border-amber-300 hover:text-amber-700"
            }`}
          >
            {opt.label}
          </Link>
        ))}
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="admin-card p-5">
            <p className="text-[10.5px] tracking-[0.14em] uppercase font-semibold text-stone-500 mb-2">
              {k.label}
            </p>
            <p
              className={`font-serif text-2xl lg:text-[26px] leading-none font-light mb-1.5 ${
                k.tone === "up" ? "text-emerald-700" : k.tone === "down" ? "text-rose-600" : "text-stone-900"
              }`}
            >
              {k.value}
            </p>
            {k.sub && <p className="text-[11px] font-medium text-stone-400 truncate">{k.sub}</p>}
          </div>
        ))}
      </div>

      {/* Revenue chart */}
      <MonthlySalesChart data={overview.monthly} />

      {/* Orders + breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <MonthlyOrdersChart data={overview.monthly} />

        <div className="admin-card p-6">
          <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800 mb-1">
            Revenue by Category
          </h2>
          <p className="text-[12.5px] text-stone-400 mb-5">{overview.rangeLabel}</p>
          {categoryRevenue.length === 0 ? (
            <p className="text-[14px] text-stone-400 py-6 text-center">No sales in this period yet.</p>
          ) : (
            <ul className="space-y-3.5">
              {categoryRevenue.map((c) => (
                <li key={c.category}>
                  <div className="flex items-center justify-between text-[13px] mb-1.5">
                    <span className="text-stone-700 font-medium truncate pr-3">{c.label}</span>
                    <span className="text-stone-500 whitespace-nowrap font-semibold">{formatPrice(c.revenue)}</span>
                  </div>
                  <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-600 rounded-full"
                      style={{ width: `${(c.revenue / maxCategoryRevenue) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="admin-card p-6">
          <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800 mb-1">
            Top Products
          </h2>
          <p className="text-[12.5px] text-stone-400 mb-5">By revenue, {overview.rangeLabel.toLowerCase()}</p>
          {topProducts.length === 0 ? (
            <p className="text-[14px] text-stone-400 py-6 text-center">No sales in this period yet.</p>
          ) : (
            <ul className="space-y-3.5">
              {topProducts.map((p) => (
                <li key={p.slug ?? p.name}>
                  <div className="flex items-center justify-between text-[13px] mb-1.5">
                    <span className="text-stone-700 font-medium truncate pr-3">{p.name}</span>
                    <span className="text-stone-500 whitespace-nowrap font-semibold">{formatPrice(p.revenue)}</span>
                  </div>
                  <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden mb-1">
                    <div
                      className="h-full bg-amber-600 rounded-full"
                      style={{ width: `${(p.revenue / maxProductRevenue) * 100}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-stone-400">{p.unitsSold} unit{p.unitsSold === 1 ? "" : "s"} sold</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
