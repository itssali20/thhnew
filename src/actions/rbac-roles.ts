"use server";

import { revalidatePath } from "next/cache";
import type { Module, PermissionAction } from "@prisma/client";
import { db } from "@/lib/db";
import { requireEmployee, RbacError } from "@/lib/rbac/permissions";
import { logAudit } from "@/lib/rbac/audit";
import { seedDefaultRoles, type RoleSeedResult } from "@/lib/rbac/role-seed";
import { SUPER_ADMIN_SLUG } from "@/lib/rbac/default-roles";

export type RoleState = { ok?: boolean; error?: string } | undefined;

/**
 * Only a Super Admin may create, rename, delete a role, or toggle a
 * permission cell, enforced structurally here, not just by the (view-only)
 * ROLES_PERMISSIONS grant every other role gets. This is what the spec means
 * by "Only the Super Admin should be able to create or modify roles."
 */
async function requireSuperAdmin() {
  const ctx = await requireEmployee();
  if (!ctx.isSuperAdmin) throw new RbacError("Only a Super Admin can manage roles and permissions.");
  return ctx;
}

export async function runDefaultRoleSeed(): Promise<{ ok: true; result: RoleSeedResult } | { ok: false; error: string }> {
  try {
    await requireSuperAdmin();
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
  const result = await seedDefaultRoles();
  revalidatePath("/admin/roles");
  return { ok: true, result };
}

export async function createRole(_prev: RoleState, formData: FormData): Promise<RoleState> {
  let ctx;
  try {
    ctx = await requireSuperAdmin();
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!name) return { error: "Name is required." };

  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const existing = await db.employeeRole.findUnique({ where: { slug } });
  if (existing) return { error: `A role named "${name}" already exists.` };

  const count = await db.employeeRole.count();
  const role = await db.employeeRole.create({
    data: { name, slug, description: description || null, isSystem: false, order: count },
  });

  await logAudit(ctx, { action: "Role created", module: "ROLES_PERMISSIONS", recordId: role.id, newValue: { name, slug } });
  revalidatePath("/admin/roles");
  return { ok: true };
}

export async function updateRole(roleId: string, _prev: RoleState, formData: FormData): Promise<RoleState> {
  let ctx;
  try {
    ctx = await requireSuperAdmin();
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!name) return { error: "Name is required." };

  const before = await db.employeeRole.findUnique({ where: { id: roleId } });
  if (!before) return { error: "Role not found." };

  await db.employeeRole.update({ where: { id: roleId }, data: { name, description: description || null } });
  await logAudit(ctx, {
    action: "Role renamed",
    module: "ROLES_PERMISSIONS",
    recordId: roleId,
    previousValue: { name: before.name, description: before.description },
    newValue: { name, description },
  });
  revalidatePath("/admin/roles");
  return { ok: true };
}

export async function deleteRole(roleId: string): Promise<RoleState> {
  let ctx;
  try {
    ctx = await requireSuperAdmin();
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const role = await db.employeeRole.findUnique({
    where: { id: roleId },
    include: { _count: { select: { employees: true } } },
  });
  if (!role) return { error: "Role not found." };
  if (role.isSystem) return { error: "Default system roles can't be deleted." };
  if (role._count.employees > 0) {
    return { error: `Reassign the ${role._count.employees} employee(s) on this role before deleting it.` };
  }

  await db.employeeRole.delete({ where: { id: roleId } });
  await logAudit(ctx, { action: "Role deleted", module: "ROLES_PERMISSIONS", recordId: roleId, previousValue: { name: role.name } });
  revalidatePath("/admin/roles");
  return { ok: true };
}

/** Toggle a single (module, action) permission cell for a role. */
export async function toggleRolePermission(
  roleId: string,
  module: Module,
  action: PermissionAction,
  granted: boolean
): Promise<RoleState> {
  let ctx;
  try {
    ctx = await requireSuperAdmin();
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }

  const role = await db.employeeRole.findUnique({ where: { id: roleId } });
  if (!role) return { error: "Role not found." };
  if (role.slug === SUPER_ADMIN_SLUG) {
    return { error: "The Super Admin role always has full access and can't be edited." };
  }

  if (granted) {
    await db.rolePermission.upsert({
      where: { roleId_module_action: { roleId, module, action } },
      create: { roleId, module, action },
      update: {},
    });
  } else {
    await db.rolePermission.deleteMany({ where: { roleId, module, action } });
  }

  await logAudit(ctx, {
    action: granted ? "Permission granted" : "Permission revoked",
    module: "ROLES_PERMISSIONS",
    recordId: roleId,
    newValue: { module, action, granted },
  });
  revalidatePath("/admin/roles");
  return { ok: true };
}
