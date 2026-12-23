"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { OrderStatus, Category, TradeStatus, TradeTier, AvailabilityStatus, OpenBoxCondition, Prisma, VipTier } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { couponSchema } from "@/lib/validations";
import { normalizeCode } from "@/lib/coupons";
import { reversePointsForOrder, awardStoreCredit, revokeStoreCredit, deductStoreCredit } from "@/lib/loyalty";
import { HOME_BANNER_ID } from "@/lib/home-banner";
import { SHIPPING_MESSAGE_ID } from "@/lib/shipping-message";
import { WARRANTY_PRODUCT_TYPES } from "@/lib/warranty-terms";
import { GALLERY_CATEGORIES } from "@/lib/design/constants";
import { markOrderShipped } from "@/lib/shipping/mark-shipped";
import { pushOrderToZoho, fetchZohoShipmentForOrder, pollPendingZohoShipments } from "@/lib/zoho/inventory";
import { notifyModule } from "@/lib/rbac/notifications";
import { requirePermission } from "@/lib/rbac/permissions";
import { logAudit, resolveEmployeeName } from "@/lib/rbac/audit";
import {
  isTrackingAutomationConfigured,
  pollTrackingStatus,
} from "@/lib/shipping/ups-tracking";
import { applyDeliveredEvent } from "@/lib/shipping/delivery-event";
import {
  sendOrderDeliveredEmail,
  sendOrderPreparingEmail,
  sendTradeApprovedEmail,
  sendTradeRejectedEmail,
} from "@/lib/email";
import { returnDeadline } from "@/lib/returns";
import { TRADE_TIERS, TIER_LABEL, TIER_DISCOUNT } from "@/lib/trade-constants";
import { TIER_ORDER } from "@/lib/loyalty-constants";
import { products as staticProducts } from "@/data/products";

const APP_URL = process.env.AUTH_URL ?? "http://localhost:3000";

export type AdminState = { ok?: boolean; error?: string } | undefined;

/** Parses a VariantEditor hidden JSON field into an array of plain row objects. */
function parseVariantJson(formData: FormData, field: string): Record<string, unknown>[] {
  const raw = String(formData.get(field) ?? "").trim();
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
      : [];
  } catch {
    return [];
  }
}

/** Color variants from the admin's VariantEditor, saved as the `finishes` column. */
function parseColorVariants(formData: FormData) {
  return parseVariantJson(formData, "colors")
    .map((r) => {
      const name = String(r.name ?? "").trim();
      const colorRaw = String(r.color ?? "").trim();
      const color = /^#[0-9a-fA-F]{6}$/.test(colorRaw) ? colorRaw : "#8a8a8a";
      const image = String(r.image ?? "").trim();
      const description = String(r.description ?? "").trim();
      return {
        name,
        color,
        ...(image ? { image } : {}),
        ...(description ? { description } : {}),
      };
    })
    .filter((f) => f.name);
}

/**
 * Lenient numeric parse for admin-entered money/count fields. Strips currency
 * symbols, commas and trailing units so "50ft", "$1,299.00" and "300W" all
 * read as numbers instead of being silently dropped as NaN.
 */
function parseLooseNumber(raw: unknown): number | undefined {
  const s = String(raw ?? "").trim();
  if (!s) return undefined;
  const match = s.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  if (!match) return undefined;
  const n = Number(match[0]);
  return Number.isFinite(n) ? n : undefined;
}

/** Admin-defined spec pairs on a variant, e.g. Length / Gauge / Max Watts. */
function parseVariantAttrs(raw: unknown): { label: string; value: string }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((a) => {
      const o = (typeof a === "object" && a !== null ? a : {}) as Record<string, unknown>;
      return { label: String(o.label ?? "").trim(), value: String(o.value ?? "").trim() };
    })
    .filter((a) => a.label && a.value);
}

/** Size/wattage variants from the admin's VariantEditor, saved as the `sizes` column. */
function parseSizeVariants(formData: FormData) {
  return parseVariantJson(formData, "sizes")
    .map((r) => {
      const name = String(r.name ?? "").trim();
      const price = parseLooseNumber(r.price);
      const priceDelta = parseLooseNumber(r.priceDelta);
      const comparePrice = parseLooseNumber(r.comparePrice);
      const stock = parseLooseNumber(r.stock);
      const sku = String(r.sku ?? "").trim();
      const image = String(r.image ?? "").trim();
      const description = String(r.description ?? "").trim();
      const attrs = parseVariantAttrs(r.attrs);
      // An option described purely by its specifications still needs a button
      // label, fall back to the first spec value rather than rendering blank.
      const buttonLabel = name || attrs[0]?.value || "";
      return {
        name: buttonLabel,
        ...(price != null ? { price } : {}),
        ...(price == null && priceDelta != null ? { priceDelta } : {}),
        ...(comparePrice != null ? { comparePrice } : {}),
        ...(stock != null ? { stock: Math.max(0, Math.round(stock)) } : {}),
        ...(sku ? { sku } : {}),
        ...(image ? { image } : {}),
        ...(description ? { description } : {}),
        ...(attrs.length ? { attrs } : {}),
      };
    })
    .filter((s) => s.name);
}

/** Throws if the caller isn't an admin, every admin action calls this first. */
export async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }
  return session.user;
}

const ORDER_STATUSES = Object.values(OrderStatus);
const AVAILABILITY_STATUSES = Object.values(AvailabilityStatus);
const OPEN_BOX_CONDITIONS = Object.values(OpenBoxCondition);

export async function updateOrderStatus(
  orderId: string,
  status: string
): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("ORDERS", status === "CANCELLED" ? "CANCEL" : "CHANGE_STATUS");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  if (!ORDER_STATUSES.includes(status as OrderStatus)) {
    return { error: "Invalid status." };
  }

  // An order can never be flipped to Shipped by hand without a real tracking
  // number, that would email the customer a shipping confirmation with nothing
  // to track. Shipping happens through the warehouse flow (Zoho webhook /
  // "Check Zoho for Shipment" / "Enter Tracking"), which is the only path that
  // sets the carrier + tracking and notifies the customer.
  if (status === "DISPATCHED") {
    const existing = await db.order.findUnique({
      where: { id: orderId },
      select: { trackingNumber: true },
    });
    if (!existing?.trackingNumber) {
      return {
        error:
          "Can't mark this order Shipped without a tracking number. Use “Check Zoho for Shipment” or “Enter Tracking” so the customer gets real tracking.",
      };
    }
  }

  // Record the delivery date the first time an order is marked DELIVERED, the
  // return window is measured from this timestamp (carrier confirmation).
  let deliveredAt: Date | undefined;
  if (status === "DELIVERED") {
    const existing = await db.order.findUnique({
      where: { id: orderId },
      select: { deliveredAt: true },
    });
    if (!existing?.deliveredAt) deliveredAt = new Date();
  }

  await db.order.update({
    where: { id: orderId },
    data: {
      status: status as OrderStatus,
      ...(deliveredAt ? { deliveredAt } : {}),
    },
  });

  await logAudit(ctx, {
    action: "Order status changed",
    module: "ORDERS",
    recordId: orderId,
    newValue: { status },
  });

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return { ok: true };
}

/** Revalidate every surface that shows an order's status. */
async function revalidateOrder(orderId: string) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { orderNumber: true },
  });
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  revalidatePath("/account");
  if (order) revalidatePath(`/order/${order.orderNumber}`);
}

/**
 * STEP 3, "Send to Warehouse".
 *
 * Pushes the reviewed, paid order to Zoho for fulfillment (Contact → confirmed
 * Sales Order → Invoice, with the customer's shipping address so the dispatcher
 * never re-keys it) and moves the THH status to "Processing at Warehouse".
 *
 * This means ONLY that the warehouse now has the order to prepare. It explicitly
 * does NOT mark the order shipped, does NOT create a shipment or tracking number
 * in Zoho, and does NOT email the customer. The order becomes SHIPPED only once
 * the dispatcher completes the real shipment in Zoho (see `syncShipmentFromZoho`
 * and the /api/webhooks/zoho shipment webhook).
 */
export async function sendOrderToWarehouse(orderId: string): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("ORDERS", "CHANGE_STATUS");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const order = await db.order.findUnique({
    where: { id: orderId },
    select: {
      status: true,
      trackingNumber: true,
      orderNumber: true,
      email: true,
      fullName: true,
      items: { select: { name: true, image: true, finish: true } },
    },
  });
  if (!order) return { error: "Order not found." };
  if (order.trackingNumber) return { error: "This order has already shipped." };
  if (!["PAID", "SENT_TO_WAREHOUSE"].includes(order.status)) {
    return { error: `Only a paid order can be sent to the warehouse (this one is ${order.status}).` };
  }

  const res = await pushOrderToZoho(orderId);
  if (!res.ok) return { error: res.reason ?? "Could not send the order to Zoho." };

  await db.order.update({
    where: { id: orderId },
    data: { status: "SENT_TO_WAREHOUSE", zohoSyncedAt: new Date() },
  });

  await logAudit(ctx, {
    action: "Order sent to warehouse",
    module: "ORDERS",
    recordId: orderId,
    previousValue: { status: order.status },
    newValue: { status: "SENT_TO_WAREHOUSE" },
  });
  void notifyModule("SHIPMENTS", {
    title: "New order sent to warehouse",
    body: order.orderNumber,
    link: "/admin/orders",
  });

  // Only sent the first time an order moves to Preparing, a re-sync (status
  // already SENT_TO_WAREHOUSE) shouldn't re-notify the customer.
  if (order.status === "PAID") {
    await sendOrderPreparingEmail({
      to: order.email,
      customerName: order.fullName?.split(" ")[0] ?? "there",
      orderNumber: order.orderNumber,
      orderUrl: `${APP_URL}/order/${order.orderNumber}`,
      items: order.items.map((it) => ({ name: it.name, image: it.image, finish: it.finish })),
    }).catch((err) => console.error("[admin] preparing email failed:", err));
  }

  await revalidateOrder(orderId);
  return { ok: true };
}

export type ShipmentSyncState =
  | { ok: true; shipped: true; trackingNumber: string; carrier: string }
  | { ok: true; shipped: false; message: string }
  | { ok: false; error: string };

/**
 * STEP 5 (pull), read the REAL shipment back from Zoho.
 *
 * Once the warehouse dispatcher has packed the order and assigned a real carrier
 * and tracking number in Zoho, this pulls that shipment across and marks the THH
 * order SHIPPED, which sends the customer their shipping-confirmation email.
 *
 * The Zoho webhook (/api/webhooks/zoho) does this automatically; this button is
 * the manual pull for when the webhook isn't configured or needs a nudge.
 * If the warehouse hasn't shipped yet, it reports that and changes nothing.
 */
export async function syncShipmentFromZoho(orderId: string): Promise<ShipmentSyncState> {
  let ctx;
  try {
    ctx = await requirePermission("SHIPMENTS", "CHANGE_STATUS");
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const lookup = await fetchZohoShipmentForOrder(orderId);
  if (!lookup.ok) return { ok: false, error: lookup.reason };
  if (!lookup.shipped) return { ok: true, shipped: false, message: lookup.reason };

  const res = await markOrderShipped(orderId, {
    carrier: lookup.carrier,
    trackingNumber: lookup.trackingNumber,
    shippedAt: lookup.shipDate ?? undefined,
    zohoShipmentId: lookup.zohoShipmentId,
  });
  if (!res.ok) return { ok: false, error: res.error };

  await logAudit(ctx, {
    action: "Order marked shipped (Zoho sync)",
    module: "SHIPMENTS",
    recordId: orderId,
    newValue: { carrier: lookup.carrier, trackingNumber: lookup.trackingNumber },
  });

  await revalidateOrder(orderId);
  return { ok: true, shipped: true, trackingNumber: lookup.trackingNumber, carrier: lookup.carrier };
}

/**
 * STEP 5 (manual fallback), an admin enters the real carrier + tracking number
 * the warehouse assigned. Same effect as the Zoho sync: the order becomes SHIPPED
 * and the customer gets the shipping-confirmation email with real tracking.
 *
 * There is no way to mark an order shipped without a real tracking number.
 */
export async function markOrderShippedManually(
  orderId: string,
  carrier: string,
  trackingNumber: string
): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("SHIPMENTS", "CHANGE_STATUS");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  if (!trackingNumber?.trim()) {
    return { error: "Enter the real tracking number assigned by the warehouse." };
  }

  const res = await markOrderShipped(orderId, {
    carrier: carrier?.trim() || "UPS",
    trackingNumber: trackingNumber.trim(),
  });
  if (!res.ok) return { error: res.error };
  if (res.alreadyShipped) return { error: "This order has already been marked shipped." };

  await logAudit(ctx, {
    action: "Order marked shipped (manual entry)",
    module: "SHIPMENTS",
    recordId: orderId,
    newValue: { carrier, trackingNumber },
  });

  await revalidateOrder(orderId);
  return { ok: true };
}

export type TrackingRefreshState =
  | { ok: true; status: string; delivered: boolean }
  | { ok?: false; error: string }
  | undefined;

/**
 * Poll UPS right now for a single order's live status. Used by the admin
 * "Check tracking" button so staff don't have to wait for the scheduled poll.
 * If UPS reports delivered, the order is flipped automatically.
 */
export async function refreshOrderTracking(orderId: string): Promise<TrackingRefreshState> {
  await requireAdmin();

  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { trackingNumber: true, deliveredAt: true },
  });
  if (!order?.trackingNumber) return { error: "This order has no tracking number yet, dispatch it first." };
  if (order.deliveredAt) return { ok: true, status: "DELIVERED", delivered: true };

  const result = await pollTrackingStatus(order.trackingNumber);
  if (!result) return { error: "UPS tracking isn't configured, or the request failed." };

  if (result.status === "DELIVERED") {
    await applyDeliveredEvent(order.trackingNumber, result.deliveredAt);
    return { ok: true, status: "DELIVERED", delivered: true };
  }

  revalidatePath("/admin/orders");
  return { ok: true, status: result.status, delivered: false };
}

export type ZohoShipmentPollState =
  | { ok: true; checked: number; shipped: number }
  | { ok: false; error: string }
  | undefined;

/**
 * Manual trigger for the same shipment poll the cron runs on a schedule, 
 * for accounts whose Zoho plan doesn't include Webhooks (so orders would
 * otherwise only pick up a real tracking number whenever the cron next fires,
 * or when checked one at a time via "Check Zoho for Shipment").
 */
export async function pollAllZohoShipments(): Promise<ZohoShipmentPollState> {
  let ctx;
  try {
    ctx = await requirePermission("ORDERS", "CHANGE_STATUS");
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const result = await pollPendingZohoShipments();
  if (!result.ok) return { ok: false, error: result.reason };

  if (result.shipped > 0) {
    await logAudit(ctx, {
      action: "Bulk Zoho shipment poll",
      module: "SHIPMENTS",
      newValue: { checked: result.checked, shipped: result.shipped },
    });
  }

  revalidatePath("/admin/orders");
  return { ok: true, checked: result.checked, shipped: result.shipped };
}

/**
 * Dev/staging only, simulates the UPS delivery webhook firing for an order,
 * so the automatic delivery pipeline (deliveredAt, return-window email, etc.)
 * can be exercised without a real UPS account. Disabled once real webhook
 * automation is configured, at that point the real carrier drives delivery.
 */
export async function simulateCarrierDelivery(orderId: string): Promise<AdminState> {
  await requireAdmin();
  if (isTrackingAutomationConfigured()) {
    return { error: "Live UPS tracking is configured, delivery is detected automatically." };
  }

  const order = await db.order.findUnique({ where: { id: orderId }, select: { trackingNumber: true } });
  if (!order?.trackingNumber) return { error: "This order has no tracking number yet, dispatch it first." };

  const res = await applyDeliveredEvent(order.trackingNumber);
  if (!res.ok) return { error: res.reason ?? "Could not simulate delivery." };
  return { ok: true };
}

/**
 * Manual fallback only, marks an order DELIVERED without a carrier webhook
 * event (e.g. non-UPS shipment, or a missed webhook). Prefer letting the UPS
 * tracking webhook do this automatically; use this as a last resort.
 */
export async function markOrderDeliveredManually(orderId: string): Promise<AdminState> {
  await requireAdmin();

  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { items: { select: { name: true, image: true, product: { select: { slug: true } } } } },
  });
  if (!order) return { error: "Order not found." };
  if (order.deliveredAt) return { ok: true };

  const deliveredAt = new Date();
  await db.order.update({
    where: { id: orderId },
    data: { status: "DELIVERED", deliveredAt },
  });

  if (order.trackingNumber) {
    const deadline = returnDeadline(deliveredAt);
    // Awaited, not fire-and-forget, this is a server action that returns to
    // the client shortly after (see revalidatePath below), and Vercel can
    // freeze the instance the moment that response goes out.
    await sendOrderDeliveredEmail({
      to: order.email,
      customerName: order.fullName?.split(" ")[0] ?? "there",
      orderNumber: order.orderNumber,
      carrier: order.shippingCarrier ?? "UPS",
      trackingNumber: order.trackingNumber,
      trackingUrl: `${APP_URL}/order/${order.orderNumber}`,
      orderUrl: `${APP_URL}/order/${order.orderNumber}`,
      returnEligibleUntil: deadline?.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) ?? "",
      deliveredDate: deliveredAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      items: order.items.map((it) => ({ name: it.name, image: it.image, productSlug: it.product?.slug ?? null })),
    }).catch((err) => console.error("[admin] delivered email failed:", err));
  }

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  revalidatePath(`/order/${order.orderNumber}`);
  return { ok: true };
}

/**
 * Mark an order as refunded (e.g. a returned item). Reverses the loyalty
 * points earned on that order. Idempotent, re-clicking does nothing once the
 * order is already REFUNDED, so points are never clawed back twice.
 */
export async function markOrderRefunded(orderId: string): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("REFUNDS", "REFUND");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true, userId: true, orderNumber: true, total: true },
  });
  if (!order) return { error: "Order not found." };
  if (order.status === "REFUNDED") return { ok: true };

  await db.order.update({
    where: { id: orderId },
    data: { status: "REFUNDED" },
  });

  await logAudit(ctx, {
    action: "Order marked refunded",
    module: "REFUNDS",
    recordId: orderId,
    previousValue: { status: order.status },
    newValue: { status: "REFUNDED", amount: Number(order.total) },
  });

  if (order.userId) {
    await reversePointsForOrder(order.userId, order.id, order.orderNumber).catch(
      (err) => console.error("[admin] point reversal failed:", err)
    );
    revalidatePath(`/admin/customers/${order.userId}`);
  }

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return { ok: true };
}

/**
 * Block a customer for improper conduct (fraud, abuse, chargeback disputes,
 * etc.). Blocked customers can't sign in (src/auth.ts) or place a new order
 * (src/actions/orders.ts) even if they already have an open session.
 */
export async function blockCustomer(userId: string, reason: string): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("CUSTOMERS", "CHANGE_STATUS");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true, blocked: true } });
  if (!user) return { error: "Customer not found." };
  if (user.role === "ADMIN") return { error: "Employee accounts can't be blocked here, use Employees." };
  if (user.blocked) return { ok: true };

  await db.user.update({
    where: { id: userId },
    data: { blocked: true, blockedAt: new Date(), blockedReason: reason.trim() || null },
  });

  await logAudit(ctx, {
    action: "Customer blocked",
    module: "CUSTOMERS",
    recordId: userId,
    previousValue: { blocked: false },
    newValue: { blocked: true, reason: reason.trim() || null },
  });

  revalidatePath(`/admin/customers/${userId}`);
  revalidatePath("/admin/customers");
  return { ok: true };
}

/** Restore a blocked customer's ability to sign in and place orders. */
export async function unblockCustomer(userId: string): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("CUSTOMERS", "CHANGE_STATUS");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { blocked: true } });
  if (!user) return { error: "Customer not found." };
  if (!user.blocked) return { ok: true };

  await db.user.update({
    where: { id: userId },
    data: { blocked: false, blockedAt: null, blockedReason: null },
  });

  await logAudit(ctx, {
    action: "Customer unblocked",
    module: "CUSTOMERS",
    recordId: userId,
    previousValue: { blocked: true },
    newValue: { blocked: false },
  });

  revalidatePath(`/admin/customers/${userId}`);
  revalidatePath("/admin/customers");
  return { ok: true };
}

/**
 * Manually grant store credit (THH Credit) to any customer, e.g. a birthday
 * gift, a goodwill gesture, a service-recovery credit. Unlike `grantThhCredit`
 * (Trade-program specific), this is the general-purpose admin tool.
 */
export async function addCustomerStoreCredit(
  userId: string,
  amount: number,
  reason: string
): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("CUSTOMERS", "EDIT");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) return { error: "Customer not found." };

  const issuedByName = await resolveEmployeeName(ctx);
  const res = await awardStoreCredit(userId, amount, reason || "Store credit", {
    issuedByEmployeeId: ctx.employeeId,
    issuedByName,
  });
  if (!res.ok) return { error: res.error };

  await logAudit(ctx, {
    action: "Store credit granted",
    module: "CUSTOMERS",
    recordId: userId,
    newValue: { amount, reason: reason || "Store credit" },
  });

  revalidatePath(`/admin/customers/${userId}`);
  revalidatePath("/admin/customers");
  revalidatePath("/admin/loyalty");
  return { ok: true };
}

/** Manually pull back an unused store credit grant, e.g. issued in error or left unused too long. */
export async function revokeCustomerStoreCredit(storeCreditId: string): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("CUSTOMERS", "EDIT");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const credit = await db.storeCredit.findUnique({
    where: { id: storeCreditId },
    include: { loyaltyAccount: { select: { userId: true } } },
  });
  if (!credit) return { error: "Store credit not found." };

  const revokedByName = await resolveEmployeeName(ctx);
  const res = await revokeStoreCredit(storeCreditId, revokedByName);
  if (!res.ok) return { error: res.error };

  await logAudit(ctx, {
    action: "Store credit revoked",
    module: "CUSTOMERS",
    recordId: credit.loyaltyAccount.userId,
    previousValue: { remaining: Number(credit.remaining) },
    newValue: { remaining: 0, revokedBy: revokedByName },
  });

  revalidatePath(`/admin/customers/${credit.loyaltyAccount.userId}`);
  revalidatePath("/admin/customers");
  revalidatePath("/admin/loyalty");
  return { ok: true };
}

/**
 * Manually deduct a specific dollar amount off a customer's overall store
 * credit balance, e.g. correcting an accidental over-grant or clawing back
 * credit tied to a chargeback. Unlike revokeCustomerStoreCredit (which zeroes
 * out one specific grant), this pulls the amount off the balance as a whole,
 * oldest grant first, and never exceeds what's actually available.
 */
export async function deductCustomerStoreCredit(
  userId: string,
  amount: number,
  reason: string
): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("CUSTOMERS", "EDIT");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) return { error: "Customer not found." };

  const res = await deductStoreCredit(userId, amount, reason || "Manual adjustment");
  if (!res.ok) return { error: res.error };

  await logAudit(ctx, {
    action: "Store credit deducted",
    module: "CUSTOMERS",
    recordId: userId,
    newValue: { amount: res.amountDeducted, reason: reason || "Manual adjustment" },
  });

  revalidatePath(`/admin/customers/${userId}`);
  revalidatePath("/admin/customers");
  revalidatePath("/admin/loyalty");
  return { ok: true };
}

/**
 * Create/update the single homepage promo banner. Revalidates the tagged
 * cache + the homepage so the change appears on the storefront immediately.
 */
export async function updateHomeBanner(
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireAdmin();

  const heading = String(formData.get("heading") ?? "").trim();
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  const eyebrow = String(formData.get("eyebrow") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const ctaLabel = String(formData.get("ctaLabel") ?? "").trim();
  const ctaHref = String(formData.get("ctaHref") ?? "").trim();
  const alignRaw = String(formData.get("align") ?? "left").trim();
  const align = ["left", "center", "right"].includes(alignRaw) ? alignRaw : "left";
  const active = formData.get("active") === "on";

  if (!heading) return { error: "A heading is required." };
  if (!imageUrl) return { error: "A background image URL is required." };
  if (active && ctaLabel && !ctaHref) {
    return { error: "Add a button link, or clear the button label." };
  }

  const data = {
    active,
    heading,
    imageUrl,
    eyebrow: eyebrow || null,
    body: body || null,
    ctaLabel: ctaLabel || null,
    ctaHref: ctaHref || null,
    align,
  };

  await db.homeBanner.upsert({
    where: { id: HOME_BANNER_ID },
    create: { id: HOME_BANNER_ID, ...data },
    update: data,
  });

  revalidatePath("/");
  revalidatePath("/admin/banner");
  return { ok: true };
}

export async function updateShippingMessage(
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireAdmin();

  const message = String(formData.get("message") ?? "").trim();
  const active = formData.get("active") === "on";

  if (!message) return { error: "A shipping message is required." };

  await db.shippingMessage.upsert({
    where: { id: SHIPPING_MESSAGE_ID },
    create: { id: SHIPPING_MESSAGE_ID, active, message },
    update: { active, message },
  });

  revalidatePath("/");
  revalidatePath("/cart");
  revalidatePath("/checkout");
  revalidatePath("/shipping");
  revalidatePath("/admin/shipping-message");
  return { ok: true };
}

export async function updateWarrantyTerm(
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireAdmin();

  const productType = String(formData.get("productType") ?? "").trim();
  const label = String(formData.get("label") ?? "").trim();
  const text = String(formData.get("text") ?? "").trim();

  const valid = WARRANTY_PRODUCT_TYPES.some((t) => t.slug === productType);
  if (!valid) return { error: "Unknown product type." };
  if (!label) return { error: "A warranty label is required." };
  if (!text) return { error: "Warranty coverage text is required." };

  const order = WARRANTY_PRODUCT_TYPES.findIndex((t) => t.slug === productType);

  await db.warrantyTerm.upsert({
    where: { productType },
    create: { productType, label, text, order },
    update: { label, text, order },
  });

  revalidatePath("/");
  revalidatePath("/warranty");
  revalidatePath("/warranty/policy");
  revalidatePath("/products", "layout");
  revalidatePath("/admin/warranty-terms");
  return { ok: true };
}

/**
 * Step 12, curate a design into (or out of) the public gallery. An admin sets
 * a category + display title and toggles `featured`; only featured projects with
 * a category appear on /design/gallery.
 */
export async function curateGalleryDesign(
  projectId: string,
  data: { featured: boolean; category: string | null; title: string | null }
): Promise<AdminState> {
  await requireAdmin();

  const category =
    data.category && GALLERY_CATEGORIES.includes(data.category as (typeof GALLERY_CATEGORIES)[number])
      ? data.category
      : null;

  if (data.featured && !category) {
    return { error: "Pick a gallery category before publishing." };
  }

  await db.designProject.update({
    where: { id: projectId },
    data: {
      featured: data.featured,
      galleryCategory: category,
      title: data.title?.trim() || null,
    },
  });

  revalidatePath("/admin/designs");
  revalidatePath("/design/gallery");
  revalidatePath(`/design/${projectId}`);
  return { ok: true };
}

const VALID_TIERS = TRADE_TIERS.map((t) => t.value) as string[];

/**
 * Step 14, review a THH Trade application. Approving requires picking one of
 * the three fixed membership tiers (Trade Member 15% / Professional Member 20% /
 * Elite Member 25%), which sets the member's checkout discount and (optionally)
 * publishes them to the designer directory. Rejecting clears both.
 *
 * Emails fire only on an actual status *transition* (PENDING/REJECTED →
 * APPROVED, or PENDING/APPROVED → REJECTED) or a tier change on an already
 * approved account, not on a no-op "Update" click that changes nothing.
 */
export async function reviewTradeApplication(
  accountId: string,
  data: { status: string; tier: string | null; isPublic: boolean }
): Promise<AdminState> {
  await requireAdmin();

  if (!Object.values(TradeStatus).includes(data.status as TradeStatus)) {
    return { error: "Invalid status." };
  }
  const approved = data.status === "APPROVED";
  if (approved && !VALID_TIERS.includes(data.tier ?? "")) {
    return { error: "Choose a membership tier to approve this application." };
  }

  const before = await db.tradeAccount.findUnique({
    where: { id: accountId },
    include: { user: { select: { name: true, email: true } } },
  });
  if (!before) return { error: "Trade application not found." };

  const tier = approved ? (data.tier as TradeTier) : null;
  const pct = approved ? TIER_DISCOUNT[data.tier as string] : 0;

  await db.tradeAccount.update({
    where: { id: accountId },
    data: {
      status: data.status as TradeStatus,
      tier,
      discountPercent: pct,
      isPublic: approved ? data.isPublic : false,
      approvedAt: approved ? new Date() : null,
    },
  });

  const email = before.user?.email;
  const name = before.user?.name?.split(" ")[0] ?? "there";
  const tierChanged = approved && (before.status !== "APPROVED" || before.tier !== tier);
  const newlyRejected = !approved && data.status === "REJECTED" && before.status !== "REJECTED";

  if (email && tierChanged) {
    void sendTradeApprovedEmail({
      to: email,
      name,
      companyName: before.companyName,
      tierLabel: TIER_LABEL[tier as string],
      discountPercent: pct,
    });
  } else if (email && newlyRejected) {
    void sendTradeRejectedEmail({ to: email, name, companyName: before.companyName });
  }

  revalidatePath("/admin/trade");
  revalidatePath("/designers");
  revalidatePath("/account/trade");
  revalidatePath("/account");
  return { ok: true };
}

/** Step 13, grant THH Credit (store credit) to a Designer Community member. */
export async function grantThhCredit(
  userId: string,
  amount: number,
  reason: string
): Promise<AdminState> {
  const actor = await requireAdmin();
  const employee = await db.employee.findUnique({
    where: { userId: actor.id },
    select: { id: true, user: { select: { name: true, email: true } } },
  });
  const issuedByName = employee?.user.name || employee?.user.email || actor.name || actor.email || "Admin";

  const res = await awardStoreCredit(userId, amount, reason || "THH Trade credit", {
    issuedByEmployeeId: employee?.id ?? null,
    issuedByName,
  });
  if (!res.ok) return { error: res.error };
  revalidatePath("/admin/trade");
  revalidatePath(`/admin/customers/${userId}`);
  revalidatePath("/admin/loyalty");
  return { ok: true };
}

export async function updateProduct(
  productId: string,
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("PRODUCTS", "EDIT");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }
  const priceBefore = await db.product.findUnique({
    where: { id: productId },
    select: { price: true, name: true, isThursdaySale: true, thursdaySaleOriginalPrice: true },
  });

  const name = String(formData.get("name") ?? "").trim();
  const priceInput = Number(formData.get("price"));
  const comparePriceRaw = formData.get("comparePrice");
  const stockRaw = formData.get("stock");
  const description = String(formData.get("description") ?? "").trim();
  const seoTitle = String(formData.get("seoTitle") ?? "").trim();
  const seoDescription = String(formData.get("seoDescription") ?? "").trim();
  const imageAltText = String(formData.get("imageAltText") ?? "").trim();
  const canonicalUrl = String(formData.get("canonicalUrl") ?? "").trim();
  const image = String(formData.get("image") ?? "").trim();
  const gallery = formData
    .getAll("gallery")
    .map((v) => String(v).trim())
    .filter(Boolean);
  const isNew = formData.get("isNew") === "on";
  const bestSeller = formData.get("bestSeller") === "on";
  const isFeatured = formData.get("isFeatured") === "on";
  const isPremium = formData.get("isPremium") === "on";
  const isProfessional = formData.get("isProfessional") === "on";
  const freeShippingEligible = formData.get("freeShippingEligible") === "on";
  const showWarrantyBadge = formData.get("showWarrantyBadge") === "on";
  const showShippingBadge = formData.get("showShippingBadge") === "on";
  const showCheckoutBadge = formData.get("showCheckoutBadge") === "on";
  const sku = String(formData.get("sku") ?? "").trim();

  // Gift With Purchase, buying this product includes the chosen gift free.
  const giftWithPurchaseEnabled = formData.get("giftWithPurchaseEnabled") === "on";
  const giftProductIdRaw = String(formData.get("giftProductId") ?? "").trim();
  if (giftWithPurchaseEnabled) {
    if (!giftProductIdRaw) return { error: "Choose a gift product." };
    if (giftProductIdRaw === productId) return { error: "A product can't be its own gift." };
    const giftExists = await db.product.findUnique({ where: { id: giftProductIdRaw }, select: { id: true } });
    if (!giftExists) return { error: "Selected gift product not found." };
  }
  const giftProductId = giftWithPurchaseEnabled ? giftProductIdRaw : null;

  // Early Access, hides this product from any customer below minTier
  // everywhere on the storefront (see getVisibleProducts/isVisibleToTier in
  // db-product.ts) until an admin turns this checkbox back off.
  const earlyAccess = formData.get("earlyAccess") === "on";
  const minTierRaw = String(formData.get("minTier") ?? "").trim();
  const minTier = earlyAccess && (TIER_ORDER as string[]).includes(minTierRaw) ? (minTierRaw as VipTier) : null;

  const shipsByDate = parseShipsByDate(formData.get("shipsByDate"));
  if (shipsByDate === "invalid") return { error: "Enter a valid Ships By date, or leave it blank." };

  const availabilityRaw = String(formData.get("availability") ?? "IN_STOCK").trim();
  const availability = (AVAILABILITY_STATUSES as string[]).includes(availabilityRaw)
    ? (availabilityRaw as (typeof AVAILABILITY_STATUSES)[number])
    : "IN_STOCK";

  // Special Offers, Open Box / Last Call. The discounted price itself is
  // the price/comparePrice fields above; these only control the badge,
  // disclosed condition and the short admin note.
  const isOpenBox = formData.get("isOpenBox") === "on";
  const isLastCall = formData.get("isLastCall") === "on";
  const openBoxConditionRaw = String(formData.get("openBoxCondition") ?? "").trim();
  const openBoxCondition =
    isOpenBox && (OPEN_BOX_CONDITIONS as string[]).includes(openBoxConditionRaw)
      ? (openBoxConditionRaw as OpenBoxCondition)
      : null;
  const specialOfferNote = String(formData.get("specialOfferNote") ?? "").trim();

  // Thursday Sale, a one-click percent discount. `price` is computed here
  // (never trusted from the submitted field while this is on) from the saved
  // original and the entered percent, so saving again with a different
  // percent always recomputes from the true original instead of compounding
  // on an already-discounted price. Unchecking restores that original.
  const isThursdaySale = formData.get("isThursdaySale") === "on";
  const thursdaySalePercentRaw = formData.get("thursdaySalePercent");
  const thursdaySalePercent = isThursdaySale && thursdaySalePercentRaw
    ? Math.min(90, Math.max(1, Math.round(Number(thursdaySalePercentRaw))))
    : null;
  if (isThursdaySale && (!thursdaySalePercent || Number.isNaN(thursdaySalePercent))) {
    return { error: "Enter a discount percentage (1 to 90) for the Thursday Sale." };
  }

  const round2 = (n: number) => Math.round(n * 100) / 100;
  let price = priceInput;
  let thursdaySaleOriginalPrice: number | null = null;
  let thursdaySaleComparePrice: number | null = null;
  if (isThursdaySale && thursdaySalePercent) {
    const baseline = priceBefore?.thursdaySaleOriginalPrice != null
      ? Number(priceBefore.thursdaySaleOriginalPrice)
      : Number(priceBefore?.price ?? priceInput);
    price = round2(baseline * (1 - thursdaySalePercent / 100));
    thursdaySaleOriginalPrice = baseline;
    thursdaySaleComparePrice = baseline;
  } else if (priceBefore?.isThursdaySale && priceBefore.thursdaySaleOriginalPrice != null) {
    // Was on, just turned off, restore the pre-discount price.
    price = Number(priceBefore.thursdaySaleOriginalPrice);
  }

  const whatsIncluded = String(formData.get("whatsIncluded") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const keyFeatures = String(formData.get("keyFeatures") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  // "Label: Value" per line, e.g. "Wattage: 12W · 800 lm", parsed into the
  // same {label, value} shape the storefront's Technical Specifications
  // table (and static catalog's `specs` field) already expects.
  const specs = String(formData.get("specs") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(":");
      return idx === -1
        ? { label: line, value: "" }
        : { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
    })
    .filter((s) => s.label && s.value);

  const finishes = parseColorVariants(formData);
  const sizes = parseSizeVariants(formData);
  const isCertified = formData.get("isCertified") === "on";
  const variantLabel = String(formData.get("variantLabel") ?? "").trim() || null;
  const variantCategory = String(formData.get("variantCategory") ?? "").trim() || null;

  // Story section, only saved as an override when the admin has filled in
  // the required trio (title/body/image); leaving all three blank reverts
  // this product to the static catalog's own story (if it has one).
  const storyTitle = String(formData.get("storyTitle") ?? "").trim();
  const storyBody = String(formData.get("storyBody") ?? "").trim();
  const storyImage = String(formData.get("storyImage") ?? "").trim();
  const storyButtonLabel = String(formData.get("storyButtonLabel") ?? "").trim();
  const storyButtonHref = String(formData.get("storyButtonHref") ?? "").trim();
  const story =
    storyTitle && storyBody && storyImage
      ? {
          title: storyTitle,
          body: storyBody,
          image: storyImage,
          ...(storyButtonLabel ? { buttonLabel: storyButtonLabel } : {}),
          ...(storyButtonHref ? { buttonHref: storyButtonHref } : {}),
        }
      : Prisma.JsonNull;

  const docUrl = (field: string) => {
    const v = String(formData.get(field) ?? "").trim();
    return v || null;
  };

  if (!name) return { error: "Name is required." };
  if (Number.isNaN(price) || price < 0) return { error: "Enter a valid price." };
  if (!image) return { error: "Product image is required." };

  if (sku) {
    const skuTaken = await db.product.findFirst({ where: { sku, id: { not: productId } } });
    if (skuTaken) return { error: `SKU "${sku}" is already used by another product.` };
  }

  await db.product.update({
    where: { id: productId },
    data: {
      name,
      price,
      comparePrice: isThursdaySale
        ? thursdaySaleComparePrice
        : comparePriceRaw && String(comparePriceRaw).length
          ? Number(comparePriceRaw)
          : null,
      isThursdaySale,
      thursdaySalePercent,
      thursdaySaleOriginalPrice,
      stock: stockRaw && String(stockRaw).length ? Number(stockRaw) : undefined,
      description: description || null,
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      imageAltText: imageAltText || null,
      canonicalUrl: canonicalUrl || null,
      image,
      gallery,
      isNew,
      bestSeller,
      isFeatured,
      isPremium,
      isProfessional,
      freeShippingEligible,
      giftWithPurchaseEnabled,
      giftProductId,
      earlyAccess,
      minTier,
      availability,
      shipsByDate,
      whatsIncluded,
      keyFeatures,
      specs,
      finishes,
      sizes,
      variantLabel,
      variantCategory,
      isCertified,
      story,
      showWarrantyBadge,
      showShippingBadge,
      showCheckoutBadge,
      installPdfUrl: docUrl("installPdfUrl"),
      userManualUrl: docUrl("userManualUrl"),
      wiringDiagramUrl: docUrl("wiringDiagramUrl"),
      smartSetupUrl: docUrl("smartSetupUrl"),
      videoInstallUrl: docUrl("videoInstallUrl"),
      arModelUrl: docUrl("arModelUrl"),
      arPlacement: String(formData.get("arPlacement") ?? "") === "wall" ? "wall" : "floor",
      sku: sku || null,
      isOpenBox,
      openBoxCondition,
      isLastCall,
      specialOfferNote: specialOfferNote || null,
    },
  });

  if (priceBefore && Number(priceBefore.price) !== price) {
    await logAudit(ctx, {
      action: "Product price changed",
      module: "PRODUCTS",
      recordId: productId,
      previousValue: { price: Number(priceBefore.price) },
      newValue: { price },
    });
  }

  // "layout" busts the root layout and everything nested under it, i.e. the
  // whole site. A product's price/stock/badges/gift-with-purchase can show
  // up anywhere (its own page, collections, search, related products on
  // another product's page, Kitchen & Bath, ...), listing out just a few of
  // those pages left the rest stale, see the matching comment on
  // revalidateStorefront in actions/taxonomy.ts for the full story.
  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}`);
  return { ok: true };
}

/** Delete a product. Order history is preserved (OrderItem keeps a snapshot). */
/**
 * A product built into the static catalog file (src/data/products.ts) can't
 * be removed by deleting its DB row, several storefront pages read that file
 * directly and have no idea a row was ever deleted, so it just comes back
 * (and the row itself gets silently recreated the next time catalog sync
 * runs). Soft-delete it instead, every storefront listing filters on this.
 * Admin-created products (no static counterpart) still hard-delete, there's
 * no static file entry for them to keep reappearing from.
 */
export async function deleteProduct(productId: string): Promise<AdminState> {
  const ctx = await requirePermission("PRODUCTS", "DELETE");
  const product = await db.product.findUnique({ where: { id: productId }, select: { name: true, slug: true } });
  if (!product) return { ok: true };

  const isStatic = staticProducts.some((p) => p.id === product.slug);
  if (isStatic) {
    try {
      await db.product.update({ where: { id: productId }, data: { deletedAt: new Date() } });
    } catch (err) {
      // The soft-delete column only exists once its migration has been applied.
      if ((err as { code?: string })?.code === "P2022") {
        return { error: "Deleting catalog products needs a pending database update. Run the latest migration, then try again." };
      }
      throw err;
    }
  } else {
    await db.product.delete({ where: { id: productId } });
  }

  await logAudit(ctx, { action: "Product deleted", module: "PRODUCTS", recordId: productId, previousValue: { name: product.name } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
  return { ok: true };
}

const CATEGORIES = Object.values(Category);

/**
 * Parse the admin form's `yyyy-mm-dd` Ships By field. Returns null when blank
 * (clearing the date) or "invalid" for a malformed value, so the caller can
 * reject it rather than silently writing an Invalid Date. The date-only ISO
 * form parses as UTC midnight, which is exactly what the @db.Date column and
 * shipsByLabel's UTC formatting expect.
 */
function parseShipsByDate(raw: FormDataEntryValue | null): Date | null | "invalid" {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "invalid";
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? "invalid" : parsed;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Create a new product from the admin "New Product" form, with every field the Edit form supports. */
export async function createProduct(
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  let ctx;
  try {
    ctx = await requirePermission("PRODUCTS", "EDIT");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const name = String(formData.get("name") ?? "").trim();
  const slug = slugify(String(formData.get("slug") || name));
  const priceInput = Number(formData.get("price"));
  const comparePriceRaw = formData.get("comparePrice");
  const category = String(formData.get("category") ?? "");
  const material = String(formData.get("material") ?? "").trim();
  const subcategoryLabel = String(formData.get("subcategoryLabel") ?? "").trim();
  const image = String(formData.get("image") ?? "").trim();
  const gallery = formData
    .getAll("gallery")
    .map((v) => String(v).trim())
    .filter(Boolean);
  const description = String(formData.get("description") ?? "").trim();
  const seoTitle = String(formData.get("seoTitle") ?? "").trim();
  const seoDescription = String(formData.get("seoDescription") ?? "").trim();
  const imageAltText = String(formData.get("imageAltText") ?? "").trim();
  const canonicalUrl = String(formData.get("canonicalUrl") ?? "").trim();
  const stockRaw = formData.get("stock");
  const sku = String(formData.get("sku") ?? "").trim();
  const shipsByDate = parseShipsByDate(formData.get("shipsByDate"));
  if (shipsByDate === "invalid") return { error: "Enter a valid Ships By date, or leave it blank." };

  const isNew = formData.get("isNew") === "on";
  const bestSeller = formData.get("bestSeller") === "on";
  const isFeatured = formData.get("isFeatured") === "on";
  const isPremium = formData.get("isPremium") === "on";
  const isProfessional = formData.get("isProfessional") === "on";
  const freeShippingEligible = formData.get("freeShippingEligible") === "on";
  const showWarrantyBadge = formData.get("showWarrantyBadge") === "on";
  const showShippingBadge = formData.get("showShippingBadge") === "on";
  const showCheckoutBadge = formData.get("showCheckoutBadge") === "on";

  const availabilityRaw = String(formData.get("availability") ?? "IN_STOCK").trim();
  const availability = (AVAILABILITY_STATUSES as string[]).includes(availabilityRaw)
    ? (availabilityRaw as (typeof AVAILABILITY_STATUSES)[number])
    : "IN_STOCK";

  // Special Offers, Open Box / Last Call, same rules as updateProduct.
  const isOpenBox = formData.get("isOpenBox") === "on";
  const isLastCall = formData.get("isLastCall") === "on";
  const openBoxConditionRaw = String(formData.get("openBoxCondition") ?? "").trim();
  const openBoxCondition =
    isOpenBox && (OPEN_BOX_CONDITIONS as string[]).includes(openBoxConditionRaw)
      ? (openBoxConditionRaw as OpenBoxCondition)
      : null;
  const specialOfferNote = String(formData.get("specialOfferNote") ?? "").trim();

  // Thursday Sale, same one-click percent discount as updateProduct, but
  // with no prior saved price to reference, the entered price itself is the
  // baseline the percent discounts from.
  const isThursdaySale = formData.get("isThursdaySale") === "on";
  const thursdaySalePercentRaw = formData.get("thursdaySalePercent");
  const thursdaySalePercent = isThursdaySale && thursdaySalePercentRaw
    ? Math.min(90, Math.max(1, Math.round(Number(thursdaySalePercentRaw))))
    : null;
  if (isThursdaySale && (!thursdaySalePercent || Number.isNaN(thursdaySalePercent))) {
    return { error: "Enter a discount percentage (1 to 90) for the Thursday Sale." };
  }
  const round2 = (n: number) => Math.round(n * 100) / 100;
  let price = priceInput;
  let thursdaySaleOriginalPrice: number | null = null;
  let thursdaySaleComparePrice: number | null = null;
  if (isThursdaySale && thursdaySalePercent) {
    thursdaySaleOriginalPrice = priceInput;
    thursdaySaleComparePrice = priceInput;
    price = round2(priceInput * (1 - thursdaySalePercent / 100));
  }

  const whatsIncluded = String(formData.get("whatsIncluded") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const keyFeatures = String(formData.get("keyFeatures") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const specs = String(formData.get("specs") ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(":");
      return idx === -1
        ? { label: line, value: "" }
        : { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
    })
    .filter((s) => s.label && s.value);

  const finishes = parseColorVariants(formData);
  const sizes = parseSizeVariants(formData);
  const isCertified = formData.get("isCertified") === "on";
  const variantLabel = String(formData.get("variantLabel") ?? "").trim() || null;
  const variantCategory = String(formData.get("variantCategory") ?? "").trim() || null;

  const storyTitle = String(formData.get("storyTitle") ?? "").trim();
  const storyBody = String(formData.get("storyBody") ?? "").trim();
  const storyImage = String(formData.get("storyImage") ?? "").trim();
  const storyButtonLabel = String(formData.get("storyButtonLabel") ?? "").trim();
  const storyButtonHref = String(formData.get("storyButtonHref") ?? "").trim();
  const story =
    storyTitle && storyBody && storyImage
      ? {
          title: storyTitle,
          body: storyBody,
          image: storyImage,
          ...(storyButtonLabel ? { buttonLabel: storyButtonLabel } : {}),
          ...(storyButtonHref ? { buttonHref: storyButtonHref } : {}),
        }
      : Prisma.JsonNull;

  const docUrl = (field: string) => {
    const v = String(formData.get(field) ?? "").trim();
    return v || null;
  };

  if (!name) return { error: "Name is required." };
  if (!slug) return { error: "Slug is required." };
  if (Number.isNaN(price) || price < 0) return { error: "Enter a valid price." };
  if (!CATEGORIES.includes(category as Category)) {
    return { error: "Choose a valid category." };
  }
  if (!image) return { error: "Product image is required." };

  const existing = await db.product.findUnique({ where: { slug } });
  if (existing) return { error: `Slug "${slug}" is already in use.` };

  if (sku) {
    const skuTaken = await db.product.findUnique({ where: { sku } });
    if (skuTaken) return { error: `SKU "${sku}" is already in use.` };
  }

  // Gift With Purchase, buying this product includes the chosen gift free.
  const giftWithPurchaseEnabled = formData.get("giftWithPurchaseEnabled") === "on";
  const giftProductIdRaw = String(formData.get("giftProductId") ?? "").trim();
  if (giftWithPurchaseEnabled) {
    if (!giftProductIdRaw) return { error: "Choose a gift product." };
    const giftExists = await db.product.findUnique({ where: { id: giftProductIdRaw }, select: { id: true } });
    if (!giftExists) return { error: "Selected gift product not found." };
  }
  const giftProductId = giftWithPurchaseEnabled ? giftProductIdRaw : null;

  // Early Access, hides this product from any customer below minTier
  // everywhere on the storefront (see getVisibleProducts/isVisibleToTier in
  // db-product.ts) until an admin turns this checkbox back off.
  const earlyAccess = formData.get("earlyAccess") === "on";
  const minTierRaw = String(formData.get("minTier") ?? "").trim();
  const minTier = earlyAccess && (TIER_ORDER as string[]).includes(minTierRaw) ? (minTierRaw as VipTier) : null;

  // Taxonomy assignments, read here (rather than via a second client-side
  // action after redirect) so a brand-new product is immediately visible
  // under its category/space/collection/style/filters, not invisible on the
  // storefront until someone happens to open it in Edit and re-save. This
  // was the actual cause of "product doesn't show up after uploading",
  // /collections filters only ever read these join tables, never the
  // legacy `category` field above.
  const categoryIds = formData.getAll("categoryIds") as string[];
  const spaceIds = formData.getAll("spaceIds") as string[];
  const collectionIds = formData.getAll("collectionIds") as string[];
  const styleIds = formData.getAll("styleIds") as string[];
  const filterValueIds = formData.getAll("filterValueIds") as string[];

  const createdProduct = await db.product.create({
    data: {
      slug,
      name,
      material: material || "Not specified",
      price,
      comparePrice: isThursdaySale
        ? thursdaySaleComparePrice
        : comparePriceRaw && String(comparePriceRaw).length
          ? Number(comparePriceRaw)
          : null,
      isThursdaySale,
      thursdaySalePercent,
      thursdaySaleOriginalPrice,
      // "/products/placeholder.jpg" doesn't exist as a file, that fallback
      // always rendered a broken image, "/house.png" is a real generic shot.
      image: image || "/house.png",
      gallery,
      category: category as Category,
      subcategory: slugify(subcategoryLabel) || "general",
      subcategoryLabel: subcategoryLabel || "General",
      spaces: [],
      featured: [],
      description: description || null,
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      imageAltText: imageAltText || null,
      canonicalUrl: canonicalUrl || null,
      stock: stockRaw && String(stockRaw).length ? Number(stockRaw) : 50,
      sku: sku || null,
      shipsByDate,
      isNew,
      bestSeller,
      isFeatured,
      isPremium,
      isProfessional,
      freeShippingEligible,
      showWarrantyBadge,
      showShippingBadge,
      showCheckoutBadge,
      giftWithPurchaseEnabled,
      giftProductId,
      earlyAccess,
      minTier,
      availability,
      isOpenBox,
      openBoxCondition,
      isLastCall,
      specialOfferNote: specialOfferNote || null,
      whatsIncluded,
      keyFeatures,
      specs,
      finishes,
      sizes,
      variantLabel,
      variantCategory,
      isCertified,
      story,
      installPdfUrl: docUrl("installPdfUrl"),
      userManualUrl: docUrl("userManualUrl"),
      wiringDiagramUrl: docUrl("wiringDiagramUrl"),
      smartSetupUrl: docUrl("smartSetupUrl"),
      videoInstallUrl: docUrl("videoInstallUrl"),
      arModelUrl: docUrl("arModelUrl"),
      arPlacement: String(formData.get("arPlacement") ?? "") === "wall" ? "wall" : "floor",
    },
  });

  await db.$transaction([
    db.productCategory.createMany({
      data: categoryIds.map((categoryId) => ({ productId: createdProduct.id, categoryId })),
    }),
    db.productSpace.createMany({
      data: spaceIds.map((spaceId) => ({ productId: createdProduct.id, spaceId })),
    }),
    db.productCollection.createMany({
      data: collectionIds.map((collectionId) => ({ productId: createdProduct.id, collectionId })),
    }),
    db.productStyle.createMany({
      data: styleIds.map((styleId) => ({ productId: createdProduct.id, styleId })),
    }),
    db.productFilterValue.createMany({
      data: filterValueIds.map((filterValueId) => ({ productId: createdProduct.id, filterValueId })),
    }),
  ]);

  await logAudit(ctx, {
    action: "Product created",
    module: "PRODUCTS",
    recordId: createdProduct.id,
    newValue: { name, slug, price },
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
  redirect("/admin/products");
}

/** Create a discount coupon from the admin "Coupons" form. */
export async function createCoupon(
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireAdmin();

  const parsed = couponSchema.safeParse({
    code: normalizeCode(String(formData.get("code") ?? "")),
    percentOff: formData.get("percentOff"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { code, percentOff } = parsed.data;

  const maxRaw = formData.get("maxRedemptions");
  const expiresRaw = String(formData.get("expiresAt") ?? "").trim();

  const existing = await db.coupon.findUnique({ where: { code } });
  if (existing) return { error: `Coupon "${code}" already exists.` };

  await db.coupon.create({
    data: {
      code,
      percentOff,
      maxRedemptions:
        maxRaw && String(maxRaw).length ? Number(maxRaw) : null,
      expiresAt: expiresRaw ? new Date(expiresRaw) : null,
    },
  });

  revalidatePath("/admin/coupons");
  return { ok: true };
}

/** Enable / disable a coupon without deleting its redemption history. */
export async function toggleCoupon(
  couponId: string,
  active: boolean
): Promise<AdminState> {
  await requireAdmin();
  await db.coupon.update({ where: { id: couponId }, data: { active } });
  revalidatePath("/admin/coupons");
  return { ok: true };
}

export async function deleteCoupon(couponId: string): Promise<AdminState> {
  await requireAdmin();
  await db.coupon.delete({ where: { id: couponId } });
  revalidatePath("/admin/coupons");
  return { ok: true };
}
