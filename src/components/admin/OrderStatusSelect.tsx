"use client";

import { useTransition } from "react";
import { updateOrderStatus } from "@/actions/admin";

/**
 * Order lifecycle, in order. DISPATCHED is the "Shipped" state, it should only
 * ever be reached once a REAL tracking number comes back from the warehouse, so
 * it's set by the shipment flow rather than picked by hand here.
 */
const STATUSES: { value: string; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "PAID", label: "New Order / Paid" },
  { value: "SENT_TO_WAREHOUSE", label: "Processing at Warehouse" },
  { value: "IN_PRODUCTION", label: "In Production" },
  { value: "DISPATCHED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Canceled" },
  { value: "REFUNDED", label: "Refunded" },
];

export default function OrderStatusSelect({
  orderId,
  status,
  statusColors,
}: {
  orderId: string;
  status: string;
  statusColors?: Record<string, string>;
}) {
  const [pending, startTransition] = useTransition();

  const colorClass = statusColors?.[status] ?? "bg-stone-100 text-stone-600 ring-stone-200";

  return (
    <select
      defaultValue={status}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value;
        startTransition(async () => {
          await updateOrderStatus(orderId, next);
        });
      }}
      className={`px-3 py-1.5 text-[10px] tracking-[0.12em] uppercase font-semibold rounded-full ring-1 focus:outline-none cursor-pointer disabled:opacity-50 ${colorClass}`}
    >
      {STATUSES.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  );
}
