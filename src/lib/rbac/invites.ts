import "server-only";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { sendEmployeeInviteEmail } from "@/lib/email";

const APP_URL = process.env.AUTH_URL ?? "http://localhost:3000";
const INVITE_TTL_DAYS = 7;

/**
 * Issue a fresh "set your password" link for an employee, used for both the
 * initial account invitation and a Super Admin-triggered password reset.
 * Any previous unaccepted invite for this employee is superseded (deleted)
 * so only the newest link works.
 */
export async function issueEmployeeInvite(
  employeeId: string,
  opts: { isReset?: boolean } = {}
): Promise<{ ok: boolean; error?: string }> {
  const employee = await db.employee.findUnique({
    where: { id: employeeId },
    include: { user: { select: { name: true, email: true } }, role: { select: { name: true } } },
  });
  if (!employee) return { ok: false, error: "Employee not found." };

  await db.employeeInvite.deleteMany({ where: { employeeId, acceptedAt: null } });

  const token = randomBytes(32).toString("hex");
  await db.employeeInvite.create({
    data: {
      employeeId,
      token,
      expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60_000),
    },
  });

  await sendEmployeeInviteEmail({
    to: employee.user.email,
    employeeName: employee.user.name || employee.user.email,
    roleName: employee.role.name,
    setupUrl: `${APP_URL}/employee-invite/${token}`,
    isReset: opts.isReset,
  });

  return { ok: true };
}
