export const ORDER_STEPS = [
  { label: "Confirmed", detail: "Payment received and your order is in our system." },
  { label: "Preparing", detail: "Your fixtures are picked, inspected and packed." },
  { label: "Shipped", detail: "On its way, with a tracking number to follow." },
  { label: "Delivered", detail: "Home, and your return window begins." },
] as const;

/** Position on the four-step tracker; "Shipped" only once the warehouse assigns tracking. */
const STEP_INDEX: Record<string, number> = {
  PENDING: 0,
  PAID: 0,
  SENT_TO_WAREHOUSE: 1,
  IN_PRODUCTION: 1,
  DISPATCHED: 2,
  DELIVERED: 3,
};

export function orderStepIndex(status: string): number {
  return STEP_INDEX[status] ?? 0;
}
