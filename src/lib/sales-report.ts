import "server-only";
import type { OrderStatus } from "@prisma/client";
import { db } from "@/lib/db";
import type { MonthlySales } from "@/components/admin/MonthlySalesChart";

// Same revenue definition as the dashboard's "Total Revenue" stat: paid
// orders only, PENDING (unpaid/abandoned) and CANCELLED don't count.
const REVENUE_STATUSES: OrderStatus[] = ["PAID", "SENT_TO_WAREHOUSE", "IN_PRODUCTION", "DISPATCHED", "DELIVERED"];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const CATEGORY_LABELS: Record<string, string> = {
  outdoor: "Outdoor Lighting",
  indoor: "Indoor Lighting",
  landscape: "Landscape Lighting",
  fans: "Ceiling Fans",
  smart: "Smart Lighting",
  power: "Power & Control",
};

export type SalesRange = "6m" | "12m" | "24m" | "this-year" | "last-year";

export const RANGE_OPTIONS: { value: SalesRange; label: string }[] = [
  { value: "6m", label: "Last 6 Months" },
  { value: "12m", label: "Last 12 Months" },
  { value: "24m", label: "Last 24 Months" },
  { value: "this-year", label: "This Year" },
  { value: "last-year", label: "Last Year" },
];

export function isSalesRange(value: string): value is SalesRange {
  return RANGE_OPTIONS.some((o) => o.value === value);
}

/**
 * Resolve a range selector into [start, end) calendar-month boundaries.
 * `end` is exclusive and always a month start, the current, still-in-progress
 * month is never included, so it never shows up as a false "lowest" purely
 * for not being over yet.
 */
function resolveRange(range: SalesRange, now = new Date()): { start: Date; end: Date } {
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  switch (range) {
    case "6m":
    case "12m":
    case "24m": {
      const months = range === "6m" ? 6 : range === "12m" ? 12 : 24;
      const start = new Date(currentMonthStart);
      start.setMonth(start.getMonth() - months);
      return { start, end: currentMonthStart };
    }
    case "this-year":
      return { start: new Date(now.getFullYear(), 0, 1), end: currentMonthStart };
    case "last-year":
      return { start: new Date(now.getFullYear() - 1, 0, 1), end: new Date(now.getFullYear(), 0, 1) };
  }
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Revenue + order count for every calendar month in [start, end). */
async function bucketMonthly(start: Date, end: Date): Promise<MonthlySales[]> {
  const orders = await db.order.findMany({
    where: { status: { in: REVENUE_STATUSES }, createdAt: { gte: start, lt: end } },
    select: { createdAt: true, total: true },
  });

  const buckets = new Map<string, { revenue: number; orders: number }>();
  for (const order of orders) {
    const key = monthKey(order.createdAt);
    const bucket = buckets.get(key) ?? { revenue: 0, orders: 0 };
    bucket.revenue += Number(order.total);
    bucket.orders += 1;
    buckets.set(key, bucket);
  }

  const result: MonthlySales[] = [];
  const cursor = new Date(start);
  while (cursor < end) {
    const key = monthKey(cursor);
    const bucket = buckets.get(key) ?? { revenue: 0, orders: 0 };
    result.push({
      key,
      label: `${MONTH_NAMES[cursor.getMonth()]} ${cursor.getFullYear()}`,
      shortLabel: MONTH_SHORT[cursor.getMonth()],
      revenue: Math.round(bucket.revenue * 100) / 100,
      orders: bucket.orders,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return result;
}

/** Back-compat helper, the last N completed months ending now. */
export async function getMonthlySales(months = 12): Promise<MonthlySales[]> {
  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const start = new Date(currentMonthStart);
  start.setMonth(start.getMonth() - months);
  return bucketMonthly(start, currentMonthStart);
}

export type SalesOverview = {
  range: SalesRange;
  rangeLabel: string;
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
  /** Latest completed month vs the one before it, within this range. Null when there aren't 2 months to compare. */
  momGrowthPercent: number | null;
  bestMonth: MonthlySales | null;
  worstMonth: MonthlySales | null;
  monthly: MonthlySales[];
};

/** The full KPI + monthly-breakdown snapshot that powers the Monthly Sales page. */
export async function getSalesOverview(range: SalesRange): Promise<SalesOverview> {
  const { start, end } = resolveRange(range);
  const monthly = await bucketMonthly(start, end);

  const totalRevenue = Math.round(monthly.reduce((s, m) => s + m.revenue, 0) * 100) / 100;
  const totalOrders = monthly.reduce((s, m) => s + m.orders, 0);
  const avgOrderValue = totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0;

  const hasData = monthly.some((m) => m.revenue > 0);
  const bestMonth = hasData ? monthly.reduce((a, b) => (b.revenue > a.revenue ? b : a)) : null;
  const worstMonth = hasData ? monthly.reduce((a, b) => (b.revenue < a.revenue ? b : a)) : null;

  let momGrowthPercent: number | null = null;
  if (monthly.length >= 2) {
    const prev = monthly[monthly.length - 2];
    const latest = monthly[monthly.length - 1];
    if (prev.revenue > 0) momGrowthPercent = Math.round(((latest.revenue - prev.revenue) / prev.revenue) * 1000) / 10;
  }

  return {
    range,
    rangeLabel: RANGE_OPTIONS.find((o) => o.value === range)?.label ?? range,
    totalRevenue,
    totalOrders,
    avgOrderValue,
    momGrowthPercent,
    bestMonth,
    worstMonth,
    monthly,
  };
}

export type TopProduct = { name: string; slug: string | null; unitsSold: number; revenue: number };

/** Best-selling products by revenue, for the same range as the overview. */
export async function getTopProducts(range: SalesRange, limit = 8): Promise<TopProduct[]> {
  const { start, end } = resolveRange(range);
  const items = await db.orderItem.findMany({
    where: { order: { status: { in: REVENUE_STATUSES }, createdAt: { gte: start, lt: end } } },
    select: { name: true, quantity: true, unitPrice: true, product: { select: { slug: true } } },
  });

  const map = new Map<string, TopProduct>();
  for (const item of items) {
    const key = item.product?.slug ?? item.name;
    const cur = map.get(key) ?? { name: item.name, slug: item.product?.slug ?? null, unitsSold: 0, revenue: 0 };
    cur.unitsSold += item.quantity;
    cur.revenue += Number(item.unitPrice) * item.quantity;
    map.set(key, cur);
  }

  return [...map.values()]
    .map((p) => ({ ...p, revenue: Math.round(p.revenue * 100) / 100 }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

export type CategoryRevenue = { category: string; label: string; revenue: number };

/** Revenue broken down by product category, for the same range as the overview. */
export async function getRevenueByCategory(range: SalesRange): Promise<CategoryRevenue[]> {
  const { start, end } = resolveRange(range);
  const items = await db.orderItem.findMany({
    where: { order: { status: { in: REVENUE_STATUSES }, createdAt: { gte: start, lt: end } } },
    select: { quantity: true, unitPrice: true, product: { select: { category: true } } },
  });

  const map = new Map<string, number>();
  for (const item of items) {
    const category = item.product?.category ?? "other";
    map.set(category, (map.get(category) ?? 0) + Number(item.unitPrice) * item.quantity);
  }

  return [...map.entries()]
    .map(([category, revenue]) => ({
      category,
      label: CATEGORY_LABELS[category] ?? category,
      revenue: Math.round(revenue * 100) / 100,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}
