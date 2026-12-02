import "server-only";
import type { Module, PermissionAction } from "@prisma/client";
import { db } from "@/lib/db";
import { DEFAULT_ROLES } from "./default-roles";

export type RoleSeedResult = { rolesCreated: number; permissionsCreated: number };

/** Idempotent, seeds the 8 default roles and their permission grants exactly once each. */
export async function seedDefaultRoles(): Promise<RoleSeedResult> {
  let rolesCreated = 0;
  let permissionsCreated = 0;

  for (const roleDef of DEFAULT_ROLES) {
    let role = await db.employeeRole.findUnique({ where: { slug: roleDef.slug } });
    if (!role) {
      role = await db.employeeRole.create({
        data: {
          name: roleDef.name,
          slug: roleDef.slug,
          description: roleDef.description,
          isSystem: true,
          order: roleDef.order,
        },
      });
      rolesCreated++;
    }

    for (const [module, actions] of Object.entries(roleDef.grants)) {
      for (const action of actions as PermissionAction[]) {
        const exists = await db.rolePermission.findUnique({
          where: { roleId_module_action: { roleId: role.id, module: module as Module, action } },
        });
        if (!exists) {
          await db.rolePermission.create({ data: { roleId: role.id, module: module as Module, action } });
          permissionsCreated++;
        }
      }
    }
  }

  return { rolesCreated, permissionsCreated };
}
