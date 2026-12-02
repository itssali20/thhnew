import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getSalesOverview, isSalesRange, type SalesRange } from "@/lib/sales-report";

/** CSV export of the monthly sales table for the current range, admin-only. */
export async function GET(req: Request) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const rawRange = searchParams.get("range") ?? "12m";
  const range: SalesRange = isSalesRange(rawRange) ? rawRange : "12m";

  const overview = await getSalesOverview(range);

  const rows = [
    ["Month", "Revenue", "Orders", "Avg Order Value"],
    ...overview.monthly.map((m) => [
      m.label,
      m.revenue.toFixed(2),
      String(m.orders),
      m.orders > 0 ? (m.revenue / m.orders).toFixed(2) : "0.00",
    ]),
  ];
  const csv = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="monthly-sales-${range}.csv"`,
    },
  });
}
