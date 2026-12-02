import "server-only";
import type { Module, NotificationPriority } from "@prisma/client";
import { db } from "@/lib/db";
import { SUPER_ADMIN_SLUG } from "./default-roles";

/**
 * Raise an in-app notification for every ACTIVE employee whose role can VIEW
 * this module (plus the Super Admin role, which always sees everything), so
 * an employee is only ever notified about things their role actually covers.
 * Best-effort; never throws.
 */
export async function notifyModule(
  module: Module,
  input: { title: string; body?: string; link?: string; priority?: NotificationPriority }
): Promise<void> {
  try {
    const employees = await db.employee.findMany({
      where: {
        status: "ACTIVE",
        role: {
          OR: [{ slug: SUPER_ADMIN_SLUG }, { permissions: { some: { module, action: "VIEW" } } }],
        },
      },
      select: { id: true },
    });
    if (employees.length === 0) return;

    await db.employeeNotification.createMany({
      data: employees.map((e) => ({
        employeeId: e.id,
        module,
        title: input.title,
        body: input.body ?? null,
        link: input.link ?? null,
        priority: input.priority ?? "NORMAL",
      })),
    });
  } catch (err) {
    console.error("[notifications] failed to raise notification:", err);
  }
}
