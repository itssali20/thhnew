import "server-only";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { sendCustomerAccountSetupEmail } from "@/lib/email";

const APP_URL = process.env.AUTH_URL ?? "http://localhost:3000";
const INVITE_TTL_DAYS = 30;

/**
 * Issue a fresh "set your password" link for a customer account, used for the
 * auto-created account behind a guest checkout (see fulfillOrder). Any
 * previous unaccepted invite for this user is superseded (deleted) so only
 * the newest link works.
 */
export async function issueCustomerAccountInvite(userId: string, orderNumber: string): Promise<void> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
  if (!user) return;

  await db.customerAccountInvite.deleteMany({ where: { userId, acceptedAt: null } });

  const token = randomBytes(32).toString("hex");
  await db.customerAccountInvite.create({
    data: {
      userId,
      token,
      expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60_000),
    },
  });

  await sendCustomerAccountSetupEmail({
    to: user.email,
    customerName: user.name || "there",
    orderNumber,
    setupUrl: `${APP_URL}/set-password/${token}`,
  });
}

/** True if this user has a still-valid, unaccepted invite outstanding. */
export async function hasPendingCustomerInvite(userId: string): Promise<boolean> {
  const invite = await db.customerAccountInvite.findFirst({
    where: { userId, acceptedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true },
  });
  return !!invite;
}
