import "server-only";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import type { EmployeeContext } from "./permissions";

export type AuditInput = {
  action: string;
  module: string;
  recordId?: string;
  previousValue?: unknown;
  newValue?: unknown;
};

/** The acting employee's display name, resolved the same way everywhere it's needed. */
export async function resolveEmployeeName(ctx: EmployeeContext): Promise<string> {
  if (ctx.employeeId) {
    const employee = await db.employee.findUnique({
      where: { id: ctx.employeeId },
      include: { user: { select: { name: true, email: true } } },
    });
    return employee?.user.name || employee?.user.email || "Unknown";
  }
  const user = await db.user.findUnique({ where: { id: ctx.userId }, select: { name: true, email: true } });
  return user?.name || user?.email || "Legacy Admin";
}

/**
 * Append an audit log entry for a sensitive employee action. Best-effort,
 * never throws, so a logging failure can't block the action it's recording.
 * There is no update/delete path exposed anywhere for this table.
 */
export async function logAudit(ctx: EmployeeContext, input: AuditInput): Promise<void> {
  try {
    let ipAddress: string | null = null;
    try {
      const h = await headers();
      ipAddress = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
    } catch {
      // headers() is unavailable outside a request context (e.g. cron), fine.
    }

    const employeeName = await resolveEmployeeName(ctx);

    await db.auditLog.create({
      data: {
        employeeId: ctx.employeeId,
        employeeName,
        action: input.action,
        module: input.module,
        recordId: input.recordId ?? null,
        previousValue: input.previousValue == null ? undefined : (input.previousValue as object),
        newValue: input.newValue == null ? undefined : (input.newValue as object),
        ipAddress,
      },
    });
  } catch (err) {
    console.error("[audit] failed to log action:", err);
  }
}
