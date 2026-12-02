"use server";

import { revalidatePath } from "next/cache";
import type { EmployeeStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requirePermission, requireEmployee, assertCanModifyEmployee, RbacError } from "@/lib/rbac/permissions";
import { logAudit } from "@/lib/rbac/audit";
import { issueEmployeeInvite } from "@/lib/rbac/invites";

export type EmployeeState = { ok?: boolean; error?: string } | undefined;

function errorState(err: unknown): EmployeeState {
  return { error: err instanceof RbacError || err instanceof Error ? err.message : "Something went wrong." };
}

const EMPLOYEE_CODE_PREFIX = "THH-EMP-";

/** Next sequential Employee ID (THH-EMP-001, -002, …), assigned automatically at creation. */
async function generateNextEmployeeCode(): Promise<string> {
  const employees = await db.employee.findMany({
    where: { employeeCode: { startsWith: EMPLOYEE_CODE_PREFIX } },
    select: { employeeCode: true },
  });
  let maxNumber = 0;
  for (const e of employees) {
    const match = e.employeeCode?.match(/(\d+)$/);
    if (match) maxNumber = Math.max(maxNumber, parseInt(match[1], 10));
  }
  return `${EMPLOYEE_CODE_PREFIX}${String(maxNumber + 1).padStart(3, "0")}`;
}

/**
 * Create a new employee: a User account (role ADMIN, no password yet) paired
 * with an Employee profile and role assignment, then emails them a "set your
 * password" invitation. They can't sign in until they accept it.
 */
export async function createEmployee(_prev: EmployeeState, formData: FormData): Promise<EmployeeState> {
  let ctx;
  try {
    ctx = await requirePermission("EMPLOYEES", "CREATE");
  } catch (err) {
    return errorState(err);
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const jobTitle = String(formData.get("jobTitle") ?? "").trim();
  const profilePhotoUrl = String(formData.get("profilePhotoUrl") ?? "").trim();
  const roleId = String(formData.get("roleId") ?? "").trim();

  if (!fullName) return { error: "Full name is required." };
  if (!email) return { error: "Email is required." };
  if (!roleId) return { error: "Select a role." };

  const role = await db.employeeRole.findUnique({ where: { id: roleId } });
  if (!role) return { error: "Role not found." };

  const existingUser = await db.user.findUnique({ where: { email } });
  if (existingUser) return { error: "An account with this email already exists." };

  const employeeCode = await generateNextEmployeeCode();

  const user = await db.user.create({
    data: {
      name: fullName,
      email,
      phone: phone || null,
      image: profilePhotoUrl || null,
      role: "ADMIN",
      emailVerified: new Date(),
    },
  });

  const employee = await db.employee.create({
    data: {
      userId: user.id,
      employeeCode,
      jobTitle: jobTitle || null,
      roleId,
      // Stays PENDING (can't sign in) until they accept the invite, 
      // set a password and verify the emailed one-time code. See
      // completeEmployeeVerification in rbac-invite-accept.ts.
      status: "PENDING",
      invitedAt: new Date(),
      invitedById: ctx.employeeId,
      createdById: ctx.employeeId,
    },
  });

  await issueEmployeeInvite(employee.id);
  await logAudit(ctx, {
    action: "Employee created",
    module: "EMPLOYEES",
    recordId: employee.id,
    newValue: { fullName, email, roleName: role.name, jobTitle },
  });

  revalidatePath("/admin/employees");
  return { ok: true };
}

export async function updateEmployee(employeeId: string, _prev: EmployeeState, formData: FormData): Promise<EmployeeState> {
  let ctx;
  try {
    ctx = await requirePermission("EMPLOYEES", "EDIT");
    await assertCanModifyEmployee(employeeId);
  } catch (err) {
    return errorState(err);
  }

  const before = await db.employee.findUnique({
    where: { id: employeeId },
    include: { user: true, role: { select: { name: true } } },
  });
  if (!before) return { error: "Employee not found." };

  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const jobTitle = String(formData.get("jobTitle") ?? "").trim();
  const employeeCode = String(formData.get("employeeCode") ?? "").trim();
  const profilePhotoUrl = String(formData.get("profilePhotoUrl") ?? "").trim();
  const roleId = String(formData.get("roleId") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!fullName) return { error: "Full name is required." };
  if (!roleId) return { error: "Select a role." };

  // Only a Super Admin may move anyone onto (or off) the Super Admin role.
  if ((roleId !== before.roleId) && (before.role.name === "Super Admin") && !ctx.isSuperAdmin) {
    return { error: "Only a Super Admin can change a Super Admin's role." };
  }
  const targetRole = await db.employeeRole.findUnique({ where: { id: roleId } });
  if (!targetRole) return { error: "Role not found." };
  if (targetRole.slug === "super-admin" && !ctx.isSuperAdmin) {
    return { error: "Only a Super Admin can assign the Super Admin role." };
  }

  if (employeeCode && employeeCode !== before.employeeCode) {
    const codeTaken = await db.employee.findFirst({ where: { employeeCode, id: { not: employeeId } } });
    if (codeTaken) return { error: `Employee ID "${employeeCode}" is already in use.` };
  }

  await db.user.update({
    where: { id: before.userId },
    data: { name: fullName, phone: phone || null, image: profilePhotoUrl || null },
  });
  await db.employee.update({
    where: { id: employeeId },
    data: { jobTitle: jobTitle || null, employeeCode: employeeCode || null, roleId, notes: notes || null },
  });

  await logAudit(ctx, {
    action: "Employee updated",
    module: "EMPLOYEES",
    recordId: employeeId,
    previousValue: { fullName: before.user.name, jobTitle: before.jobTitle, roleName: before.role.name },
    newValue: { fullName, jobTitle, roleName: targetRole.name },
  });

  revalidatePath("/admin/employees");
  revalidatePath(`/admin/employees/${employeeId}`);
  return { ok: true };
}

/** Activate, suspend or deactivate. Suspending/deactivating force-invalidates any live session. */
export async function setEmployeeStatus(employeeId: string, status: EmployeeStatus): Promise<EmployeeState> {
  let ctx;
  try {
    ctx = await requirePermission("EMPLOYEES", "CHANGE_STATUS");
    await assertCanModifyEmployee(employeeId);
  } catch (err) {
    return errorState(err);
  }

  const before = await db.employee.findUnique({ where: { id: employeeId } });
  if (!before) return { error: "Employee not found." };

  await db.employee.update({
    where: { id: employeeId },
    data: {
      status,
      ...(status !== "ACTIVE" ? { sessionsInvalidAt: new Date() } : {}),
      ...(status === "ACTIVE" ? { failedLoginAttempts: 0, lockedUntil: null } : {}),
    },
  });

  await logAudit(ctx, {
    action: `Employee status changed to ${status}`,
    module: "EMPLOYEES",
    recordId: employeeId,
    previousValue: { status: before.status },
    newValue: { status },
  });

  revalidatePath("/admin/employees");
  revalidatePath(`/admin/employees/${employeeId}`);
  return { ok: true };
}

/**
 * Permanently delete the employee's account (the User row, cascades the
 * Employee profile). This is deliberate: an Employee row can be removed
 * without deleting the User, but that would leave an ADMIN-role User with no
 * Employee profile, which this system treats as a full-access legacy account.
 * Removing the whole login is what actually revokes access.
 */
export async function deleteEmployee(employeeId: string): Promise<EmployeeState> {
  let ctx;
  try {
    ctx = await requirePermission("EMPLOYEES", "DELETE");
    await assertCanModifyEmployee(employeeId);
  } catch (err) {
    return errorState(err);
  }

  const employee = await db.employee.findUnique({ where: { id: employeeId }, include: { user: true } });
  if (!employee) return { error: "Employee not found." };
  if (employee.userId === ctx.userId) return { error: "You can't delete your own account." };

  await db.user.delete({ where: { id: employee.userId } });

  await logAudit(ctx, {
    action: "Employee deleted",
    module: "EMPLOYEES",
    recordId: employeeId,
    previousValue: { name: employee.user.name, email: employee.user.email },
  });

  revalidatePath("/admin/employees");
  return { ok: true };
}

export async function resendInvitation(employeeId: string): Promise<EmployeeState> {
  let ctx;
  try {
    ctx = await requirePermission("EMPLOYEES", "EDIT");
  } catch (err) {
    return errorState(err);
  }
  const res = await issueEmployeeInvite(employeeId);
  if (!res.ok) return { error: res.error };
  await logAudit(ctx, { action: "Invitation resent", module: "EMPLOYEES", recordId: employeeId });
  return { ok: true };
}

export async function resetEmployeePassword(employeeId: string): Promise<EmployeeState> {
  let ctx;
  try {
    ctx = await requirePermission("EMPLOYEES", "EDIT");
    await assertCanModifyEmployee(employeeId);
  } catch (err) {
    return errorState(err);
  }
  const res = await issueEmployeeInvite(employeeId, { isReset: true });
  if (!res.ok) return { error: res.error };
  await logAudit(ctx, { action: "Password reset link sent", module: "EMPLOYEES", recordId: employeeId });
  return { ok: true };
}

/** Force-logout, any session token issued before this instant stops working on the next request. */
export async function forceLogoutEmployee(employeeId: string): Promise<EmployeeState> {
  let ctx;
  try {
    ctx = await requireEmployee();
    if (!ctx.isSuperAdmin) throw new RbacError("Only a Super Admin can force a logout.");
  } catch (err) {
    return errorState(err);
  }

  await db.employee.update({ where: { id: employeeId }, data: { sessionsInvalidAt: new Date() } });
  await logAudit(ctx, { action: "Forced logout", module: "EMPLOYEES", recordId: employeeId });
  revalidatePath("/admin/employees");
  return { ok: true };
}

/**
 * One-click bridge for the site's pre-existing admin account(s): an ADMIN-role
 * User with no Employee profile is currently treated as a full-access legacy
 * Super Admin. This lets that person formally onboard themselves as a real
 * Employee on the Super Admin role, so they show up in Employee management
 * like everyone else instead of being permanently invisible to it.
 */
export async function setUpOwnEmployeeProfile(): Promise<EmployeeState> {
  const ctx = await requireEmployee();
  if (ctx.employeeId) return { error: "You already have an employee profile." };

  const superAdminRole = await db.employeeRole.findUnique({ where: { slug: "super-admin" } });
  if (!superAdminRole) {
    return { error: "Default roles haven't been seeded yet, seed them first." };
  }

  const employee = await db.employee.create({
    // Self-onboarding an already-signed-in admin, they're inherently verified,
    // so stamp emailOtpVerifiedAt to skip the first-login OTP gate.
    data: { userId: ctx.userId, roleId: superAdminRole.id, status: "ACTIVE", emailOtpVerifiedAt: new Date() },
  });

  await logAudit(
    { ...ctx, employeeId: employee.id },
    { action: "Employee profile self-onboarded", module: "EMPLOYEES", recordId: employee.id }
  );

  revalidatePath("/admin/employees");
  return { ok: true };
}
