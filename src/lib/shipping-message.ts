import "server-only";
import { db } from "@/lib/db";

/** Single editable site-wide shipping message, one row, fixed id. */
export const SHIPPING_MESSAGE_ID = "shipping-message";

export const DEFAULT_SHIPPING_MESSAGE = "Complimentary Standard Shipping on Eligible Orders";

export type ShippingMessageData = NonNullable<
  Awaited<ReturnType<typeof getShippingMessage>>
>;

/** Raw record for the admin editor (includes inactive). */
export async function getShippingMessage() {
  return db.shippingMessage.findUnique({ where: { id: SHIPPING_MESSAGE_ID } });
}

/**
 * The message text to show across the storefront. Falls back to the default
 * copy if no row exists yet or the message has been switched off, so the site
 * never silently reverts to promising unconditional free shipping.
 */
export async function getActiveShippingMessage(): Promise<string> {
  const row = await getShippingMessage();
  if (!row || !row.active || !row.message.trim()) return DEFAULT_SHIPPING_MESSAGE;
  return row.message;
}
