import Link from "next/link";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import OrderStatusSelect from "@/components/admin/OrderStatusSelect";
import OrderFulfillmentActions from "@/components/admin/OrderFulfillmentActions";
import ZohoOrderStatus from "@/components/admin/ZohoOrderStatus";
import { isTrackingAutomationConfigured } from "@/lib/shipping/ups-tracking";
import { zohoConfigured } from "@/lib/zoho/zoho-client";
import { getAssignmentsFor } from "@/lib/rbac/assignments";
import AssignSelect from "@/components/admin/AssignSelect";
import PollZohoShipmentsButton from "@/components/admin/PollZohoShipmentsButton";

export const metadata = { title: "Orders, Admin" };

const statusColors: Record<string, string> = {
  PENDING:       "bg-yellow-50 text-yellow-700 ring-yellow-200",
  PAID:          "bg-blue-50 text-blue-700 ring-blue-200",
  IN_PRODUCTION: "bg-purple-50 text-purple-700 ring-purple-200",
  SENT_TO_WAREHOUSE: "bg-blue-50 text-blue-700 ring-blue-200",
  DISPATCHED:    "bg-indigo-50 text-indigo-700 ring-indigo-200",
  DELIVERED:     "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED:     "bg-red-50 text-red-500 ring-red-200",
  REFUNDED:      "bg-rose-50 text-rose-600 ring-rose-200",
};

export default async function AdminOrders() {
  const orders = await db.order.findMany({
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });
  const liveTrackingConfigured = isTrackingAutomationConfigured();
  const zohoIsConfigured = zohoConfigured();
  const [assignments, employees] = await Promise.all([
    getAssignmentsFor("ORDER", orders.map((o) => o.id)),
    db.employee.findMany({
      where: { status: "ACTIVE" },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const employeeOptions = employees.map((e) => ({ id: e.id, name: e.user.name || e.user.email }));

  return (
    <div>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
            Manage
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
            Orders{" "}
            <span className="text-stone-300 text-3xl">({orders.length})</span>
          </h1>
        </div>
        {zohoIsConfigured && <PollZohoShipmentsButton />}
      </div>

      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        {orders.length === 0 ? (
          <p className="text-[14px] font-light text-stone-400 p-10 text-center">
            No orders yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-200">
              <thead className="bg-stone-50 border-b border-stone-100">
                <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                  <th className="px-6 py-3.5">Order</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Customer</th>
                  <th className="px-6 py-3.5">Items</th>
                  <th className="px-6 py-3.5 text-right">Total</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Assigned</th>
                  <th className="px-6 py-3.5">Fulfillment</th>
                  <th className="px-6 py-3.5">Zoho</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-6 py-4">
                      <Link
                        href={`/order/${o.orderNumber}`}
                        className="text-[13px] font-semibold text-stone-900 hover:text-amber-700 transition-colors"
                      >
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-[13px] text-stone-500 whitespace-nowrap">
                      {o.createdAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-6 py-4 text-[13px] text-stone-500">{o.email}</td>
                    <td className="px-6 py-4 text-[13px] text-stone-500">{o.items.length}</td>
                    <td className="px-6 py-4 text-right text-[14px] font-semibold text-stone-900">
                      {formatPrice(Number(o.total))}
                    </td>
                    <td className="px-6 py-4">
                      <OrderStatusSelect orderId={o.id} status={o.status} statusColors={statusColors} />
                    </td>
                    <td className="px-6 py-4">
                      <AssignSelect
                        entityType="ORDER"
                        entityId={o.id}
                        employees={employeeOptions}
                        currentEmployeeId={assignments[o.id]?.employeeId ?? null}
                        revalidate="/admin/orders"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <OrderFulfillmentActions
                        orderId={o.id}
                        status={o.status}
                        trackingNumber={o.trackingNumber}
                        carrier={o.shippingCarrier}
                        deliveredAt={o.deliveredAt?.toISOString() ?? null}
                        liveTrackingConfigured={liveTrackingConfigured}
                      />
                    </td>
                    <td className="px-6 py-4">
                      <ZohoOrderStatus orderId={o.id} synced={!!o.zohoInvoiceId} configured={zohoIsConfigured} />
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
