"use server";

import { revalidatePath } from "next/cache";
import { authenticator } from "otplib";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { requireEmployee } from "@/lib/rbac/permissions";
import { logAudit } from "@/lib/rbac/audit";

const ISSUER = "THH Living Admin";

export type TwoFactorSetupResult =
  | { ok: true; secret: string; qrDataUrl: string }
  | { ok: false; error: string };

/**
 * Begin (or restart) 2FA enrollment for the CURRENT signed-in employee. Stores
 * a new secret immediately but leaves twoFactorEnabled = false, it only
 * flips on once `confirmTwoFactorSetup` verifies a real code from the app,
 * so a half-configured secret can never silently protect (or lock out) an
 * account.
 */
export async function startTwoFactorSetup(): Promise<TwoFactorSetupResult> {
  const ctx = await requireEmployee();
  if (!ctx.employeeId) return { ok: false, error: "Set up your employee profile first." };

  const employee = await db.employee.findUnique({ where: { id: ctx.employeeId }, include: { user: true } });
  if (!employee) return { ok: false, error: "Employee not found." };

  const secret = authenticator.generateSecret();
  await db.employee.update({ where: { id: employee.id }, data: { twoFactorSecret: secret, twoFactorEnabled: false } });

  const otpauthUrl = authenticator.keyuri(employee.user.email, ISSUER, secret);
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl);

  return { ok: true, secret, qrDataUrl };
}

export type TwoFactorState = { ok?: boolean; error?: string } | undefined;

export async function confirmTwoFactorSetup(_prev: TwoFactorState, formData: FormData): Promise<TwoFactorState> {
  const ctx = await requireEmployee();
  if (!ctx.employeeId) return { error: "Set up your employee profile first." };

  const code = String(formData.get("code") ?? "").trim();
  const employee = await db.employee.findUnique({ where: { id: ctx.employeeId } });
  if (!employee?.twoFactorSecret) return { error: "Start setup again to generate a new code." };
  if (!authenticator.check(code, employee.twoFactorSecret)) return { error: "That code didn't match. Try again." };

  await db.employee.update({ where: { id: employee.id }, data: { twoFactorEnabled: true } });
  await logAudit(ctx, { action: "Two-factor authentication enabled", module: "EMPLOYEES", recordId: employee.id });

  revalidatePath("/admin/employees");
  return { ok: true };
}

/** Disable 2FA, for yourself, or (Super Admin only) for another employee recovering a lost device. */
export async function disableTwoFactor(targetEmployeeId?: string): Promise<TwoFactorState> {
  const ctx = await requireEmployee();
  const employeeId = targetEmployeeId ?? ctx.employeeId;
  if (!employeeId) return { error: "No employee profile found." };

  if (targetEmployeeId && targetEmployeeId !== ctx.employeeId && !ctx.isSuperAdmin) {
    return { error: "Only a Super Admin can disable another employee's two-factor authentication." };
  }

  await db.employee.update({ where: { id: employeeId }, data: { twoFactorEnabled: false, twoFactorSecret: null } });
  await logAudit(ctx, { action: "Two-factor authentication disabled", module: "EMPLOYEES", recordId: employeeId });

  revalidatePath("/admin/employees");
  if (targetEmployeeId) revalidatePath(`/admin/employees/${targetEmployeeId}`);
  return { ok: true };
}
