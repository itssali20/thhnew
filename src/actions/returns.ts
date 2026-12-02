"use server";

import { randomInt } from "crypto";
import { revalidatePath } from "next/cache";
import type { ReturnReason, ReturnResolution } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import {
  returnEligibility,
  countsAgainstQuota,
  RESOLUTION_LABEL,
} from "@/lib/returns";
import { sendReturnStatusEmail } from "@/lib/email";
import { notifyModule } from "@/lib/rbac/notifications";

const APP_URL = process.env.AUTH_URL ?? "http://localhost:3000";

/** Human-friendly return id, e.g. RET-8F3K2Q. */
function generateReturnNumber(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[randomInt(0, alphabet.length)];
  return `RET-${code}`;
}

const VALID_REASONS: ReturnReason[] = [
  "DAMAGED", "DEFECTIVE", "WRONG_ITEM", "NOT_AS_DESCRIBED",
  "CHANGED_MIND", "INCORRECT_SIZE", "ARRIVED_LATE", "OTHER",
];
const VALID_RESOLUTIONS: ReturnResolution[] = ["REFUND", "REPLACEMENT", "STORE_CREDIT"];

export type CreateReturnInput = {
  orderNumber: string;
  reason: ReturnReason;
  reasonDetail?: string;
  resolution: ReturnResolution;
  items: { orderItemId: string; quantity: number }[];
};

export type CreateReturnResult =
  | { ok: true; returnNumber: string }
  | { ok: false; error: string };

/** Compute how many of each order item can still be returned. */
export async function getReturnableQuantities(
  orderId: string
): Promise<Record<string, number>> {
  const [order, returns] = await Promise.all([
    db.order.findUnique({ where: { id: orderId }, include: { items: true } }),
    db.returnRequest.findMany({ where: { orderId }, include: { items: true } }),
  ]);
  if (!order) return {};

  const used: Record<string, number> = {};
  for (const r of returns) {
    if (!countsAgainstQuota(r.status)) continue;
    for (const it of r.items) {
      used[it.orderItemId] = (used[it.orderItemId] ?? 0) + it.quantity;
    }
  }
  const out: Record<string, number> = {};
  for (const it of order.items) {
    out[it.id] = Math.max(0, it.quantity - (used[it.id] ?? 0));
  }
  return out;
}

export async function createReturnRequest(
  input: CreateReturnInput
): Promise<CreateReturnResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Please sign in to start a return." };

  if (!VALID_REASONS.includes(input.reason)) return { ok: false, error: "Choose a return reason." };
  if (!VALID_RESOLUTIONS.includes(input.resolution)) return { ok: false, error: "Choose how you'd like this resolved." };

  const order = await db.order.findUnique({
    where: { orderNumber: input.orderNumber },
    include: { items: true, returns: { include: { items: true } } },
  });
  if (!order) return { ok: false, error: "Order not found." };

  // Ownership: the order belongs to the user, or shares their email.
  const owns =
    order.userId === session.user.id ||
    (session.user.email && order.email.toLowerCase() === session.user.email.toLowerCase());
  if (!owns) return { ok: false, error: "This order isn't associated with your account." };

  const eligibility = returnEligibility(order);
  if (!eligibility.eligible) {
    return { ok: false, error: eligibility.reason ?? "This order isn't eligible for returns." };
  }

  // Returnable quantity per item (ordered − already-returned).
  const used: Record<string, number> = {};
  for (const r of order.returns) {
    if (!countsAgainstQuota(r.status)) continue;
    for (const it of r.items) used[it.orderItemId] = (used[it.orderItemId] ?? 0) + it.quantity;
  }

  const byId = new Map(order.items.map((i) => [i.id, i]));
  const selected = input.items.filter((i) => i.quantity > 0);
  if (selected.length === 0) return { ok: false, error: "Select at least one item to return." };

  let refundAmount = 0;
  const itemsData: {
    orderItemId: string; name: string; image: string; finish: string | null; unitPrice: number; quantity: number;
  }[] = [];

  for (const sel of selected) {
    const oi = byId.get(sel.orderItemId);
    if (!oi) return { ok: false, error: "One of the selected items isn't part of this order." };
    const returnable = oi.quantity - (used[oi.id] ?? 0);
    if (sel.quantity > returnable) {
      return { ok: false, error: `You can return at most ${returnable} of "${oi.name}".` };
    }
    refundAmount += Number(oi.unitPrice) * sel.quantity;
    itemsData.push({
      orderItemId: oi.id,
      name: oi.name,
      image: oi.image,
      finish: oi.finish,
      unitPrice: Number(oi.unitPrice),
      quantity: sel.quantity,
    });
  }

  const returnNumber = generateReturnNumber();

  const created = await db.returnRequest.create({
    data: {
      returnNumber,
      orderId: order.id,
      userId: session.user.id,
      email: order.email,
      status: "REQUESTED",
      resolution: input.resolution,
      reason: input.reason,
      reasonDetail: input.reasonDetail?.slice(0, 500) || null,
      refundAmount,
      items: { create: itemsData },
      events: { create: { status: "REQUESTED", note: "Return request submitted." } },
    },
  });

  void sendReturnStatusEmail({
    to: order.email,
    customerName: order.fullName?.split(" ")[0] ?? "there",
    returnNumber,
    orderNumber: order.orderNumber,
    kind: "REQUESTED",
    resolutionLabel: RESOLUTION_LABEL[input.resolution],
    items: itemsData.map((i) => ({ name: i.name, quantity: i.quantity })),
    returnUrl: `${APP_URL}/account/returns/${returnNumber}`,
  });

  void notifyModule("RETURNS", {
    title: "New return request",
    body: `${returnNumber} · ${order.orderNumber}`,
    link: `/admin/returns/${created.id}`,
  });

  revalidatePath("/account");
  revalidatePath(`/order/${order.orderNumber}`);
  revalidatePath("/admin/returns");

  return { ok: true, returnNumber: created.returnNumber };
}

/** Customer cancels a return that hasn't been approved yet. */
export async function cancelReturnRequest(returnNumber: string): Promise<{ ok: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Please sign in." };

  const ret = await db.returnRequest.findUnique({ where: { returnNumber } });
  if (!ret || ret.userId !== session.user.id) return { ok: false, error: "Return not found." };
  if (ret.status !== "REQUESTED") return { ok: false, error: "This return can no longer be canceled." };

  await db.returnRequest.update({
    where: { id: ret.id },
    data: {
      status: "CANCELLED",
      events: { create: { status: "CANCELLED", note: "Canceled by customer." } },
    },
  });

  revalidatePath("/account");
  revalidatePath(`/account/returns/${returnNumber}`);
  revalidatePath("/admin/returns");
  return { ok: true };
}
