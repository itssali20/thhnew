"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireEmployee } from "@/lib/rbac/permissions";

export type EmployeeNotificationDTO = {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  priority: "NORMAL" | "HIGH";
  createdAt: string;
};

/** Fresh notification list for the signed-in employee, polled client-side so the bell updates without navigation. */
export async function listMyNotifications(): Promise<EmployeeNotificationDTO[]> {
  const ctx = await requireEmployee();
  if (!ctx.employeeId) return [];
  const rows = await db.employeeNotification.findMany({
    where: { employeeId: ctx.employeeId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return rows.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    link: n.link,
    read: n.read,
    priority: n.priority,
    createdAt: n.createdAt.toISOString(),
  }));
}

export async function markNotificationRead(id: string): Promise<void> {
  const ctx = await requireEmployee();
  if (!ctx.employeeId) return;
  await db.employeeNotification.updateMany({ where: { id, employeeId: ctx.employeeId }, data: { read: true } });
  revalidatePath("/admin");
}

export async function markAllNotificationsRead(): Promise<void> {
  const ctx = await requireEmployee();
  if (!ctx.employeeId) return;
  await db.employeeNotification.updateMany({ where: { employeeId: ctx.employeeId, read: false }, data: { read: true } });
  revalidatePath("/admin");
}
