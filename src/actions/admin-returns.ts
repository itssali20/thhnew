"use server";

import { revalidatePath } from "next/cache";
import type { ReturnStatus } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { createReturnLabel } from "@/lib/shipping/ups";
import { awardStoreCredit } from "@/lib/loyalty";
import { RESOLUTION_LABEL } from "@/lib/returns";
import { sendReturnStatusEmail } from "@/lib/email";

const APP_URL = process.env.AUTH_URL ?? "http://localhost:3000";

export type ReturnAdminState = { ok?: boolean; error?: string } | undefined;

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized");
  return session.user;
}

function loadReturn(id: string) {
  return db.returnRequest.findUnique({
    where: { id },
    include: { items: true, order: true },
  });
}

function emailBase(ret: NonNullable<Awaited<ReturnType<typeof loadReturn>>>) {
  return {
    to: ret.email,
    customerName: ret.order.fullName?.split(" ")[0] ?? "there",
    returnNumber: ret.returnNumber,
    orderNumber: ret.order.orderNumber,
    resolutionLabel: RESOLUTION_LABEL[ret.resolution],
    items: ret.items.map((i) => ({ name: i.name, quantity: i.quantity })),
    returnUrl: `${APP_URL}/account/returns/${ret.returnNumber}`,
  };
}

function revalidate(id: string, returnNumber: string) {
  revalidatePath("/admin/returns");
  revalidatePath(`/admin/returns/${id}`);
  revalidatePath("/account");
  revalidatePath(`/account/returns/${returnNumber}`);
}

/** Approve a return → generate the UPS label and email it to the customer. */
export async function approveReturn(id: string): Promise<ReturnAdminState> {
  await requireAdmin();
  const ret = await loadReturn(id);
  if (!ret) return { error: "Return not found." };
  if (ret.status !== "REQUESTED") return { error: "Only requested returns can be approved." };

  const label = await createReturnLabel({
    returnNumber: ret.returnNumber,
    from: {
      name: ret.order.fullName,
      line1: ret.order.line1,
      line2: ret.order.line2,
      city: ret.order.city,
      postalCode: ret.order.postalCode,
      country: ret.order.country,
      phone: ret.order.phone,
    },
    description: ret.items.map((i) => i.name).join(", ").slice(0, 50) || "Return",
  });

  await db.returnRequest.update({
    where: { id },
    data: {
      status: "APPROVED",
      approvedAt: new Date(),
      carrier: label.carrier,
      trackingNumber: label.trackingNumber,
      labelUrl: label.labelUrl,
      labelCreatedAt: new Date(),
      events: {
        create: {
          status: "APPROVED",
          note: `Approved. ${label.carrier} label ${label.trackingNumber} issued.`,
        },
      },
    },
  });

  void sendReturnStatusEmail({
    ...emailBase(ret),
    kind: "APPROVED",
    trackingNumber: label.trackingNumber,
    labelUrl: label.labelUrl,
  });

  revalidate(id, ret.returnNumber);
  return { ok: true };
}

/** Mark that the customer's return shipment is on its way. */
export async function markReturnInTransit(id: string): Promise<ReturnAdminState> {
  await requireAdmin();
  const ret = await loadReturn(id);
  if (!ret) return { error: "Return not found." };
  if (!["APPROVED"].includes(ret.status)) return { error: "Return must be approved first." };

  await db.returnRequest.update({
    where: { id },
    data: {
      status: "IN_TRANSIT",
      shippedAt: new Date(),
      events: { create: { status: "IN_TRANSIT", note: "Return shipment in transit." } },
    },
  });
  revalidate(id, ret.returnNumber);
  return { ok: true };
}

/** Warehouse received the package. */
export async function markReturnReceived(id: string): Promise<ReturnAdminState> {
  await requireAdmin();
  const ret = await loadReturn(id);
  if (!ret) return { error: "Return not found." };
  if (!["APPROVED", "IN_TRANSIT"].includes(ret.status)) {
    return { error: "Return isn't in a receivable state." };
  }

  await db.returnRequest.update({
    where: { id },
    data: {
      status: "RECEIVED",
      receivedAt: new Date(),
      events: { create: { status: "RECEIVED", note: "Package received; inspection pending." } },
    },
  });

  void sendReturnStatusEmail({ ...emailBase(ret), kind: "RECEIVED" });
  revalidate(id, ret.returnNumber);
  return { ok: true };
}

/**
 * Complete a return, process the chosen resolution. Store-credit is issued
 * immediately; refunds are recorded (settle the payment via your processor);
 * replacements are flagged for fulfillment.
 */
export async function completeReturn(id: string): Promise<ReturnAdminState> {
  await requireAdmin();
  const ret = await loadReturn(id);
  if (!ret) return { error: "Return not found." };
  if (!["RECEIVED", "INSPECTING"].includes(ret.status)) {
    return { error: "Mark the return as received before completing it." };
  }

  const amount = Number(ret.refundAmount ?? 0);
  let note = "";

  if (ret.resolution === "STORE_CREDIT" && ret.userId && amount > 0) {
    const res = await awardStoreCredit(ret.userId, amount, `Return ${ret.returnNumber}`);
    note = res.ok ? `Store credit of $${amount.toFixed(2)} issued.` : `Store credit failed: ${res.error}`;
  } else if (ret.resolution === "REFUND") {
    note = `Refund of $${amount.toFixed(2)} approved to original payment method.`;
  } else if (ret.resolution === "REPLACEMENT") {
    note = "Replacement flagged for fulfillment.";
  }

  await db.returnRequest.update({
    where: { id },
    data: {
      status: "COMPLETED",
      completedAt: new Date(),
      events: { create: { status: "COMPLETED", note } },
    },
  });

  void sendReturnStatusEmail({
    ...emailBase(ret),
    kind: "COMPLETED",
    refundAmount: ret.resolution === "REPLACEMENT" ? null : amount,
    note,
  });

  revalidate(id, ret.returnNumber);
  return { ok: true };
}

/** Reject a return with a reason shown to the customer. */
export async function rejectReturn(id: string, reason: string): Promise<ReturnAdminState> {
  await requireAdmin();
  const ret = await loadReturn(id);
  if (!ret) return { error: "Return not found." };
  if (["COMPLETED", "REJECTED", "CANCELLED"].includes(ret.status)) {
    return { error: "This return is already closed." };
  }

  const note = reason?.trim().slice(0, 500) || "Return request declined.";

  await db.returnRequest.update({
    where: { id },
    data: {
      status: "REJECTED",
      adminNotes: note,
      events: { create: { status: "REJECTED", note } },
    },
  });

  void sendReturnStatusEmail({ ...emailBase(ret), kind: "REJECTED", note });
  revalidate(id, ret.returnNumber);
  return { ok: true };
}
