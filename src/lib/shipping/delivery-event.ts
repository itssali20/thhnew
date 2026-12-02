import "server-only";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { returnDeadline } from "@/lib/returns";
import { sendOrderDeliveredEmail } from "@/lib/email";

const APP_URL = process.env.AUTH_URL ?? "http://localhost:3000";

/**
 * Apply a "delivered" event for a tracking number, shared by the real UPS
 * webhook handler and the dev/test delivery simulator, so both paths behave
 * identically. Idempotent: re-firing for an already-delivered order is a no-op.
 */
export async function applyDeliveredEvent(
  trackingNumber: string,
  carrierTimestamp?: Date
): Promise<{ ok: boolean; reason?: string }> {
  const order = await db.order.findUnique({
    where: { trackingNumber },
    include: { items: { select: { name: true, image: true, product: { select: { slug: true } } } } },
  });
  if (!order) return { ok: false, reason: "No order matches this tracking number." };
  if (order.deliveredAt) return { ok: true }; // already processed

  const deliveredAt = carrierTimestamp ?? new Date();

  await db.order.update({
    where: { id: order.id },
    data: { status: "DELIVERED", deliveredAt },
  });

  const deadline = returnDeadline(deliveredAt);
  // Awaited, not fire-and-forget: this runs from the UPS webhook handler,
  // which returns its response right after, and Vercel can freeze the
  // instance the moment that response goes out, killing any promise still
  // in flight (the same class of bug found in awardPoints/mark-shipped).
  await sendOrderDeliveredEmail({
    to: order.email,
    customerName: order.fullName?.split(" ")[0] ?? "there",
    orderNumber: order.orderNumber,
    carrier: order.shippingCarrier ?? "UPS",
    trackingNumber: order.trackingNumber ?? trackingNumber,
    trackingUrl: `${APP_URL}/order/${order.orderNumber}`,
    orderUrl: `${APP_URL}/order/${order.orderNumber}`,
    returnEligibleUntil:
      deadline?.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) ?? "",
    deliveredDate: deliveredAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    items: order.items.map((it) => ({ name: it.name, image: it.image, productSlug: it.product?.slug ?? null })),
  }).catch((err) => console.error("[delivery-event] delivered email failed:", err));

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  revalidatePath(`/order/${order.orderNumber}`);
  revalidatePath("/account");

  return { ok: true };
}
