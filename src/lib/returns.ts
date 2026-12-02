import type {
  ReturnReason,
  ReturnResolution,
  ReturnStatus,
} from "@prisma/client";

/**
 * Returns & Exchanges domain logic.
 *
 * The return window is measured from the **actual delivery date** (carrier
 * confirmation, recorded on `Order.deliveredAt` when the order is marked
 * DELIVERED), never from the purchase date. All eligibility dates are derived,
 * so the storefront and admin always agree.
 */

export const RETURN_WINDOW_DAYS = 30;

/** Reason → customer-facing label (mirrors the Amazon reason picker). */
export const RETURN_REASONS: { value: ReturnReason; label: string }[] = [
  { value: "DAMAGED", label: "Arrived damaged" },
  { value: "DEFECTIVE", label: "Defective / doesn't work" },
  { value: "WRONG_ITEM", label: "Received the wrong item" },
  { value: "NOT_AS_DESCRIBED", label: "Not as described" },
  { value: "INCORRECT_SIZE", label: "Incorrect size / fit" },
  { value: "CHANGED_MIND", label: "Changed my mind" },
  { value: "ARRIVED_LATE", label: "Arrived too late" },
  { value: "OTHER", label: "Other reason" },
];

export const REASON_LABEL: Record<ReturnReason, string> = Object.fromEntries(
  RETURN_REASONS.map((r) => [r.value, r.label])
) as Record<ReturnReason, string>;

export const RESOLUTIONS: { value: ReturnResolution; label: string; description: string }[] = [
  { value: "REFUND", label: "Refund to original payment", description: "Money back to your card once we receive and inspect the item." },
  { value: "REPLACEMENT", label: "Replace with the same item", description: "We ship an identical replacement at no charge." },
  { value: "STORE_CREDIT", label: "Store credit", description: "Instant-use credit added to your account after inspection." },
];

export const RESOLUTION_LABEL: Record<ReturnResolution, string> = {
  REFUND: "Refund",
  REPLACEMENT: "Replacement",
  STORE_CREDIT: "Store credit",
};

/** Status → { label, tone } for consistent badges across storefront + admin. */
export const RETURN_STATUS_META: Record<ReturnStatus, { label: string; tone: string }> = {
  REQUESTED: { label: "Requested", tone: "amber" },
  APPROVED: { label: "Approved, ship it back", tone: "blue" },
  IN_TRANSIT: { label: "In transit", tone: "indigo" },
  RECEIVED: { label: "Received", tone: "purple" },
  INSPECTING: { label: "Inspecting", tone: "purple" },
  COMPLETED: { label: "Completed", tone: "emerald" },
  REJECTED: { label: "Rejected", tone: "red" },
  CANCELLED: { label: "Canceled", tone: "stone" },
};

/** Ordered timeline used to render the progress tracker on the return page. */
export const RETURN_TIMELINE: ReturnStatus[] = [
  "REQUESTED",
  "APPROVED",
  "IN_TRANSIT",
  "RECEIVED",
  "COMPLETED",
];

const ACTIVE_STATUSES: ReturnStatus[] = [
  "REQUESTED",
  "APPROVED",
  "IN_TRANSIT",
  "RECEIVED",
  "INSPECTING",
  "COMPLETED",
];

/** True while a return still counts against an item's returnable quantity. */
export function countsAgainstQuota(status: ReturnStatus): boolean {
  return ACTIVE_STATUSES.includes(status);
}

/** The last day a delivered order can be returned, or null if not delivered. */
export function returnDeadline(deliveredAt: Date | null): Date | null {
  if (!deliveredAt) return null;
  const d = new Date(deliveredAt);
  d.setDate(d.getDate() + RETURN_WINDOW_DAYS);
  return d;
}

export function daysRemaining(deadline: Date | null, now = new Date()): number {
  if (!deadline) return 0;
  return Math.ceil((deadline.getTime() - now.getTime()) / 86_400_000);
}

type EligibilityOrder = {
  status: string;
  deliveredAt: Date | null;
};

export type Eligibility = {
  eligible: boolean;
  delivered: boolean;
  deadline: Date | null;
  daysLeft: number;
  reason?: string;
};

/**
 * Can this order be returned right now? Delivered, within the window, and not
 * already canceled/refunded.
 */
export function returnEligibility(order: EligibilityOrder, now = new Date()): Eligibility {
  const delivered = order.status === "DELIVERED" && !!order.deliveredAt;
  const deadline = returnDeadline(order.deliveredAt);
  const daysLeft = daysRemaining(deadline, now);

  if (order.status === "CANCELLED" || order.status === "REFUNDED") {
    return { eligible: false, delivered, deadline, daysLeft, reason: "This order isn't eligible for returns." };
  }
  if (!delivered) {
    return { eligible: false, delivered, deadline, daysLeft, reason: "Returns open once your order is delivered." };
  }
  if (deadline && now > deadline) {
    return { eligible: false, delivered, deadline, daysLeft: 0, reason: `The ${RETURN_WINDOW_DAYS}-day return window has closed.` };
  }
  return { eligible: true, delivered, deadline, daysLeft };
}

/** Public UPS tracking URL for a return shipment. */
export function trackingUrl(trackingNumber: string, carrier = "UPS"): string {
  if (carrier === "UPS") return `https://www.ups.com/track?loc=en_US&tracknum=${encodeURIComponent(trackingNumber)}`;
  return `https://www.google.com/search?q=${encodeURIComponent(`${carrier} ${trackingNumber} tracking`)}`;
}
