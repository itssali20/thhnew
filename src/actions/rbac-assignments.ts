"use server";

import { revalidatePath } from "next/cache";
import type { Module } from "@prisma/client";
import { requirePermission } from "@/lib/rbac/permissions";
import { assignEmployeeTo, unassign, type AssignableEntityType } from "@/lib/rbac/assignments";
import { logAudit } from "@/lib/rbac/audit";

const ENTITY_MODULE: Record<AssignableEntityType, Module> = {
  ORDER: "ORDERS",
  LIVE_CHAT: "LIVE_CHAT",
  WARRANTY: "WARRANTIES",
  RETURN: "RETURNS",
  TRADE_APPLICATION: "TRADE_PROGRAM",
  CONSULTATION: "CONSULTATIONS",
};

export type AssignState = { ok?: boolean; error?: string } | undefined;

export async function assignCase(
  entityType: AssignableEntityType,
  entityId: string,
  employeeId: string,
  revalidate: string
): Promise<AssignState> {
  let ctx;
  try {
    ctx = await requirePermission(ENTITY_MODULE[entityType], "ASSIGN");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }
  await assignEmployeeTo(entityType, entityId, employeeId, ctx.employeeId);
  await logAudit(ctx, {
    action: "Case assigned",
    module: ENTITY_MODULE[entityType],
    recordId: entityId,
    newValue: { employeeId },
  });
  revalidatePath(revalidate);
  return { ok: true };
}

export async function unassignCase(
  entityType: AssignableEntityType,
  entityId: string,
  revalidate: string
): Promise<AssignState> {
  let ctx;
  try {
    ctx = await requirePermission(ENTITY_MODULE[entityType], "ASSIGN");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unauthorized" };
  }
  await unassign(entityType, entityId);
  await logAudit(ctx, { action: "Case unassigned", module: ENTITY_MODULE[entityType], recordId: entityId });
  revalidatePath(revalidate);
  return { ok: true };
}
