import "server-only";
import { db } from "@/lib/db";

/**
 * Entity types that can carry an employee assignment, orders, live chat
 * conversations, warranty cases, return cases, trade applications,
 * consultation requests, and warehouse fulfillment tasks (which reuse the
 * order entity, since fulfillment IS the order once it's at the warehouse).
 */
export type AssignableEntityType =
  | "ORDER"
  | "LIVE_CHAT"
  | "WARRANTY"
  | "RETURN"
  | "TRADE_APPLICATION"
  | "CONSULTATION";

export type AssignmentInfo = {
  employeeId: string;
  employeeName: string;
  assignedAt: Date;
  notes: string | null;
};

/** Assign (or reassign) an entity to an employee, one row per entity, so reassigning just overwrites it. */
export async function assignEmployeeTo(
  entityType: AssignableEntityType,
  entityId: string,
  employeeId: string,
  assignedById: string | null,
  notes?: string
): Promise<void> {
  await db.employeeAssignment.upsert({
    where: { entityType_entityId: { entityType, entityId } },
    create: { entityType, entityId, employeeId, assignedById, notes: notes ?? null },
    update: { employeeId, assignedById, assignedAt: new Date(), notes: notes ?? null },
  });
}

export async function unassign(entityType: AssignableEntityType, entityId: string): Promise<void> {
  await db.employeeAssignment.deleteMany({ where: { entityType, entityId } });
}

export async function getAssignment(entityType: AssignableEntityType, entityId: string): Promise<AssignmentInfo | null> {
  const row = await db.employeeAssignment.findUnique({
    where: { entityType_entityId: { entityType, entityId } },
    include: { employee: { include: { user: { select: { name: true, email: true } } } } },
  });
  if (!row) return null;
  return {
    employeeId: row.employeeId,
    employeeName: row.employee.user.name || row.employee.user.email,
    assignedAt: row.assignedAt,
    notes: row.notes,
  };
}

/** Bulk lookup, assignments for many entity ids of the same type, keyed by entityId. */
export async function getAssignmentsFor(
  entityType: AssignableEntityType,
  entityIds: string[]
): Promise<Record<string, AssignmentInfo>> {
  if (entityIds.length === 0) return {};
  const rows = await db.employeeAssignment.findMany({
    where: { entityType, entityId: { in: entityIds } },
    include: { employee: { include: { user: { select: { name: true, email: true } } } } },
  });
  const map: Record<string, AssignmentInfo> = {};
  for (const row of rows) {
    map[row.entityId] = {
      employeeId: row.employeeId,
      employeeName: row.employee.user.name || row.employee.user.email,
      assignedAt: row.assignedAt,
      notes: row.notes,
    };
  }
  return map;
}
