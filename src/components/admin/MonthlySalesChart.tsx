export type MonthlySales = {
  key: string;
  /** Full label, e.g. "August 2025", used in tooltips/table. */
  label: string;
  /** Short label, e.g. "Aug", used under the bar. */
  shortLabel: string;
  revenue: number;
  orders: number;
};

function compactCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${Math.round(n)}`;
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

/**
 * Month-over-month revenue comparison, the last 12 completed calendar
 * months (the current, still-in-progress month is excluded so it never
 * shows up as a false "lowest" purely for being partial). Highest and
 * lowest months are called out directly, both as stat tiles and as the
 * only two bars that break from the neutral series color.
 */
export default function MonthlySalesChart({ data }: { data: MonthlySales[] }) {
  const hasData = data.some((m) => m.revenue > 0);
  const maxRevenue = Math.max(1, ...data.map((m) => m.revenue));

  const highest = hasData
    ? data.reduce((best, m) => (m.revenue > best.revenue ? m : best), data[0])
    : null;
  const lowest = hasData
    ? data.reduce((worst, m) => (m.revenue < worst.revenue ? m : worst), data[0])
    : null;

  // Clean-number gridlines: 0, and even fractions up to the max.
  const gridSteps = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div className="admin-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800">
            Monthly Sales
          </h2>
          <p className="text-[12.5px] text-stone-400 mt-1">
            Last 12 completed months, revenue from paid orders.
          </p>
        </div>

        {hasData && highest && lowest && (
          <div className="flex gap-3">
            <div className="rounded-xl bg-emerald-50 px-4 py-2.5">
              <p className="text-[10px] tracking-[0.14em] uppercase font-semibold text-emerald-700/70">
                Highest
              </p>
              <p className="text-[13.5px] font-semibold text-emerald-800">
                {highest.shortLabel} · {compactCurrency(highest.revenue)}
              </p>
            </div>
            <div className="rounded-xl bg-rose-50 px-4 py-2.5">
              <p className="text-[10px] tracking-[0.14em] uppercase font-semibold text-rose-700/70">
                Lowest
              </p>
              <p className="text-[13.5px] font-semibold text-rose-800">
                {lowest.shortLabel} · {compactCurrency(lowest.revenue)}
              </p>
            </div>
          </div>
        )}
      </div>

      {!hasData ? (
        <p className="text-[14px] text-stone-400 py-10 text-center">
          No completed months with sales yet.
        </p>
      ) : (
        <>
          {/* Chart */}
          <div className="relative pl-10">
            {/* Gridlines + axis labels */}
            <div className="absolute inset-y-0 left-0 right-0 pl-10">
              {gridSteps.map((step) => (
                <div
                  key={step}
                  className="absolute left-0 right-0 border-t border-stone-100"
                  style={{ bottom: `${step * 100}%` }}
                >
                  <span className="absolute -left-10 -translate-y-1/2 text-[10px] text-stone-400 w-9 text-right">
                    {compactCurrency(maxRevenue * step)}
                  </span>
                </div>
              ))}
            </div>

            {/* Bars */}
            <div className="relative flex items-end gap-1.5 h-56">
              {data.map((m) => {
                const pct = Math.max(2, (m.revenue / maxRevenue) * 100);
                const isHighest = highest && m.key === highest.key;
                const isLowest = lowest && m.key === lowest.key && lowest.key !== highest?.key;
                const barColor = isHighest
                  ? "bg-emerald-500"
                  : isLowest
                  ? "bg-rose-400"
                  : "bg-amber-500";
                return (
                  <div
                    key={m.key}
                    tabIndex={0}
                    className="group/bar relative flex-1 h-full flex flex-col justify-end items-center outline-none"
                  >
                    {/* Tooltip */}
                    <div className="pointer-events-none absolute bottom-full mb-2 z-10 hidden group-hover/bar:block group-focus/bar:block whitespace-nowrap rounded-lg bg-stone-900 px-3 py-2 text-center shadow-lg">
                      <p className="text-[11px] font-semibold text-white">{m.label}</p>
                      <p className="text-[12px] font-bold text-amber-300">{formatCurrency(m.revenue)}</p>
                      <p className="text-[10.5px] text-stone-300">{m.orders} order{m.orders === 1 ? "" : "s"}</p>
                    </div>

                    <div
                      className={`w-full max-w-6 rounded-t-[4px] transition-colors ${barColor} group-hover/bar:brightness-110 group-focus/bar:brightness-110`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Month labels */}
            <div className="flex gap-1.5 mt-2">
              {data.map((m) => (
                <div key={m.key} className="flex-1 text-center">
                  <span className="text-[10.5px] font-medium text-stone-500">{m.shortLabel}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Table view, full precision + month-over-month change */}
          <div className="mt-8 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold border-b border-[#efe7d9]">
                  <th className="py-2.5 pr-4">Month</th>
                  <th className="py-2.5 pr-4 text-right">Revenue</th>
                  <th className="py-2.5 pr-4 text-right">Orders</th>
                  <th className="py-2.5 text-right">Vs. Prior Month</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe7d9]">
                {data.map((m, i) => {
                  const prev = data[i - 1];
                  const change = prev && prev.revenue > 0 ? ((m.revenue - prev.revenue) / prev.revenue) * 100 : null;
                  return (
                    <tr key={m.key} className="text-[13.5px]">
                      <td className="py-2.5 pr-4 text-stone-700 font-medium">
                        {m.label}
                        {highest && m.key === highest.key && (
                          <span className="ml-2 text-[10px] tracking-wide uppercase font-semibold text-emerald-700">
                            Highest
                          </span>
                        )}
                        {lowest && m.key === lowest.key && lowest.key !== highest?.key && (
                          <span className="ml-2 text-[10px] tracking-wide uppercase font-semibold text-rose-700">
                            Lowest
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 text-right text-stone-900 font-semibold">
                        {formatCurrency(m.revenue)}
                      </td>
                      <td className="py-2.5 pr-4 text-right text-stone-600">{m.orders}</td>
                      <td className="py-2.5 text-right">
                        {change === null ? (
                          <span className="text-stone-300">—</span>
                        ) : (
                          <span className={change >= 0 ? "text-emerald-700" : "text-rose-700"}>
                            {change >= 0 ? "+" : ""}
                            {change.toFixed(1)}%
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
