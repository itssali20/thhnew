import type { MonthlySales } from "@/components/admin/MonthlySalesChart";

/**
 * Order-count companion to <MonthlySalesChart>. Kept as its own chart
 * (rather than a second axis on the revenue chart) since order count and
 * revenue are different units, a dual-axis chart would misstate one against
 * the other's scale.
 */
export default function MonthlyOrdersChart({ data }: { data: MonthlySales[] }) {
  const hasData = data.some((m) => m.orders > 0);
  const maxOrders = Math.max(1, ...data.map((m) => m.orders));

  const busiest = hasData ? data.reduce((best, m) => (m.orders > best.orders ? m : best), data[0]) : null;
  const quietest = hasData ? data.reduce((worst, m) => (m.orders < worst.orders ? m : worst), data[0]) : null;

  return (
    <div className="admin-card p-6">
      <div className="mb-6">
        <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800">
          Order Volume
        </h2>
        <p className="text-[12.5px] text-stone-400 mt-1">Orders placed per month, same period.</p>
      </div>

      {!hasData ? (
        <p className="text-[14px] text-stone-400 py-10 text-center">No orders in this period yet.</p>
      ) : (
        <div className="flex items-end gap-1.5 h-32">
          {data.map((m) => {
            const pct = Math.max(3, (m.orders / maxOrders) * 100);
            const isBusiest = busiest && m.key === busiest.key;
            const isQuietest = quietest && m.key === quietest.key && quietest.key !== busiest?.key;
            return (
              <div
                key={m.key}
                tabIndex={0}
                className="group/bar relative flex-1 h-full flex flex-col justify-end items-center outline-none"
              >
                <div className="pointer-events-none absolute bottom-full mb-2 z-10 hidden group-hover/bar:block group-focus/bar:block whitespace-nowrap rounded-lg bg-stone-900 px-3 py-2 text-center shadow-lg">
                  <p className="text-[11px] font-semibold text-white">{m.label}</p>
                  <p className="text-[12px] font-bold text-amber-300">
                    {m.orders} order{m.orders === 1 ? "" : "s"}
                  </p>
                </div>
                <span
                  className={`mb-1 text-[10px] font-semibold ${
                    isBusiest ? "text-emerald-700" : isQuietest ? "text-rose-600" : "text-transparent"
                  }`}
                >
                  {m.orders}
                </span>
                <div
                  className={`w-full max-w-6 rounded-t-[4px] transition-colors ${
                    isBusiest ? "bg-emerald-500" : isQuietest ? "bg-rose-400" : "bg-amber-500/70"
                  } group-hover/bar:brightness-110 group-focus/bar:brightness-110`}
                  style={{ height: `${pct}%` }}
                />
              </div>
            );
          })}
        </div>
      )}

      <div className="flex gap-1.5 mt-2">
        {data.map((m) => (
          <div key={m.key} className="flex-1 text-center">
            <span className="text-[10.5px] font-medium text-stone-500">{m.shortLabel}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
