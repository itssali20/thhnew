import "server-only";
import { cache } from "react";
import type { Module, PermissionAction, EmployeeStatus } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { SUPER_ADMIN_SLUG } from "./default-roles";

export type EmployeeContext = {
  userId: string;
  employeeId: string | null;
  status: EmployeeStatus | null; // null = no Employee row (legacy admin bootstrap, see below)
  roleId: string | null;
  roleSlug: string | null;
  roleName: string | null;
  /** True for the super-admin role, AND for a legacy ADMIN user with no Employee row yet. */
  isSuperAdmin: boolean;
  grants: Map<Module, Set<PermissionAction>>;
};

/**
 * Loads the acting employee's permission context for the current request.
 * Memoized per request so nav rendering + page guards + action checks don't
 * each re-query the DB.
 *
 * Returns null when there is no signed-in ADMIN-role session at all.
 *
 * Bootstrap rule: an ADMIN-role User with no Employee profile yet is treated as
 * a full-access Super Admin. This is what keeps the site's existing admin
 * account working unchanged the moment this system ships, nobody is locked
 * out because they haven't been "onboarded" as an Employee yet. Once a Super
 * Admin creates Employee profiles (including one for themselves, via the
 * one-click "Set Up My Employee Profile" action), that account is governed by
 * its assigned role like everyone else.
 */
export const getEmployeeContext = cache(async (): Promise<EmployeeContext | null> => {
  const session = await auth();
  if (session?.user?.role !== "ADMIN" || !session.user.id) return null;

  const employee = await db.employee.findUnique({
    where: { userId: session.user.id },
    include: { role: { include: { permissions: true } } },
  });

  // Force-logout: a Super Admin can invalidate every session this employee is
  // currently holding by stamping `sessionsInvalidAt`. Any JWT issued before
  // that instant is rejected here on the very next request/action, there's no
  // way to keep acting on an old token.
  if (employee?.sessionsInvalidAt && session.user.iat) {
    const issuedAt = session.user.iat * 1000;
    if (issuedAt < employee.sessionsInvalidAt.getTime()) return null;
  }

  if (!employee) {
    // Legacy bootstrap, no Employee row yet, full access preserved.
    return {
      userId: session.user.id,
      employeeId: null,
      status: null,
      roleId: null,
      roleSlug: null,
      roleName: null,
      isSuperAdmin: true,
      grants: new Map(),
    };
  }

  const grants = new Map<Module, Set<PermissionAction>>();
  for (const p of employee.role.permissions) {
    if (!grants.has(p.module)) grants.set(p.module, new Set());
    grants.get(p.module)!.add(p.action);
  }

  return {
    userId: session.user.id,
    employeeId: employee.id,
    status: employee.status,
    roleId: employee.roleId,
    roleSlug: employee.role.slug,
    roleName: employee.role.name,
    isSuperAdmin: employee.role.slug === SUPER_ADMIN_SLUG,
    grants,
  };
});

export function hasPermission(
  ctx: EmployeeContext | null,
  module: Module,
  action: PermissionAction
): boolean {
  if (!ctx) return false;
  if (ctx.isSuperAdmin) return true;
  return ctx.grants.get(module)?.has(action) ?? false;
}

/** True if the role has ANY grant at all in this module (used to show/hide nav sections). */
export function hasModuleAccess(ctx: EmployeeContext | null, module: Module): boolean {
  if (!ctx) return false;
  if (ctx.isSuperAdmin) return true;
  return (ctx.grants.get(module)?.size ?? 0) > 0;
}

export class RbacError extends Error {}

/**
 * Base employee gate, replaces the old "is this session role ADMIN" check.
 * Additionally enforces that an onboarded Employee's account is ACTIVE, so a
 * suspended or deactivated employee is rejected everywhere this is called,
 * immediately (no cached session can bypass it, this runs a fresh DB read
 * every request).
 */
export async function requireEmployee(): Promise<EmployeeContext> {
  const ctx = await getEmployeeContext();
  if (!ctx) throw new RbacError("Unauthorized");
  if (ctx.status && ctx.status !== "ACTIVE") {
    throw new RbacError(
      ctx.status === "SUSPENDED"
        ? "Your account has been suspended. Contact a Super Admin."
        : "Your account has been deactivated."
    );
  }
  return ctx;
}

/** Require a specific (module, action) grant. Throws RbacError if not authorized. */
export async function requirePermission(
  module: Module,
  action: PermissionAction
): Promise<EmployeeContext> {
  const ctx = await requireEmployee();
  if (!hasPermission(ctx, module, action)) {
    throw new RbacError(`You don't have permission to do this in ${module.replace(/_/g, " ").toLowerCase()}.`);
  }
  return ctx;
}

/** Structural rule: nobody but a Super Admin may edit/delete/change the role of a Super Admin employee. */
export async function assertCanModifyEmployee(targetEmployeeId: string): Promise<void> {
  const ctx = await requireEmployee();
  if (ctx.isSuperAdmin) return;

  const target = await db.employee.findUnique({
    where: { id: targetEmployeeId },
    include: { role: { select: { slug: true } } },
  });
  if (target?.role.slug === SUPER_ADMIN_SLUG) {
    throw new RbacError("Only a Super Admin can modify a Super Admin account.");
  }
}
