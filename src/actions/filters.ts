"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "./admin";
import { seedFiltersAndIndoorTaxonomy, type FilterSeedResult } from "@/lib/filter-seed";

export type FilterState = { ok?: boolean; error?: string } | undefined;

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// "/" with the "layout" type busts the root layout and everything nested
// under it, i.e. every route, not just "/" and "/collections", see the
// matching comment on revalidateStorefront in actions/taxonomy.ts for why
// that distinction matters (<Header />/<Footer /> render per-page, there's
// no shared layout for them to invalidate any other way).
function revalidateStorefront() {
  revalidatePath("/", "layout");
}
function revalidateAdmin() {
  revalidatePath("/admin/filters");
}

export async function runFilterSeed(): Promise<{ ok: true; result: FilterSeedResult } | { ok: false; error: string }> {
  await requireAdmin();
  const result = await seedFiltersAndIndoorTaxonomy();
  revalidateAdmin();
  revalidatePath("/admin/spaces");
  revalidatePath("/admin/styles");
  revalidateStorefront();
  return { ok: true, result };
}

/* ── Filter groups (facets) ─────────────────────────────────────────────── */

export async function createFilterGroup(_prev: FilterState, formData: FormData): Promise<FilterState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };
  const slug = slugify(name);
  const existing = await db.filterGroup.findUnique({ where: { slug } });
  if (existing) return { error: `"${name}" already exists.` };
  const count = await db.filterGroup.count();
  await db.filterGroup.create({ data: { name, slug, order: count } });
  revalidateAdmin();
  revalidateStorefront();
  return { ok: true };
}

export async function updateFilterGroup(id: string, _prev: FilterState, formData: FormData): Promise<FilterState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };
  await db.filterGroup.update({ where: { id }, data: { name } });
  revalidateAdmin();
  revalidateStorefront();
  return { ok: true };
}

export async function toggleFilterGroupActive(id: string, active: boolean): Promise<FilterState> {
  await requireAdmin();
  await db.filterGroup.update({ where: { id }, data: { active } });
  revalidateAdmin();
  revalidateStorefront();
  return { ok: true };
}

export async function deleteFilterGroup(id: string): Promise<FilterState> {
  await requireAdmin();
  await db.filterGroup.delete({ where: { id } });
  revalidateAdmin();
  revalidateStorefront();
  return { ok: true };
}

export async function reorderFilterGroup(id: string, direction: "up" | "down"): Promise<FilterState> {
  await requireAdmin();
  const item = await db.filterGroup.findUnique({ where: { id } });
  if (!item) return { error: "Not found." };
  const neighbor = await db.filterGroup.findFirst({
    where: { order: direction === "up" ? { lt: item.order } : { gt: item.order } },
    orderBy: { order: direction === "up" ? "desc" : "asc" },
  });
  if (!neighbor) return { ok: true };
  await db.$transaction([
    db.filterGroup.update({ where: { id: item.id }, data: { order: neighbor.order } }),
    db.filterGroup.update({ where: { id: neighbor.id }, data: { order: item.order } }),
  ]);
  revalidateAdmin();
  revalidateStorefront();
  return { ok: true };
}

/* ── Filter values (options within a facet) ─────────────────────────────── */

export async function createFilterValue(groupId: string, _prev: FilterState, formData: FormData): Promise<FilterState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };
  const slug = slugify(name);
  const existing = await db.filterValue.findUnique({ where: { groupId_slug: { groupId, slug } } });
  if (existing) return { error: `"${name}" already exists in this filter.` };
  const count = await db.filterValue.count({ where: { groupId } });
  await db.filterValue.create({ data: { groupId, name, slug, order: count } });
  revalidateAdmin();
  revalidateStorefront();
  return { ok: true };
}

export async function updateFilterValue(id: string, _prev: FilterState, formData: FormData): Promise<FilterState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };
  await db.filterValue.update({ where: { id }, data: { name } });
  revalidateAdmin();
  revalidateStorefront();
  return { ok: true };
}

export async function toggleFilterValueActive(id: string, active: boolean): Promise<FilterState> {
  await requireAdmin();
  await db.filterValue.update({ where: { id }, data: { active } });
  revalidateAdmin();
  revalidateStorefront();
  return { ok: true };
}

export async function deleteFilterValue(id: string): Promise<FilterState> {
  await requireAdmin();
  await db.filterValue.delete({ where: { id } });
  revalidateAdmin();
  revalidateStorefront();
  return { ok: true };
}

export async function reorderFilterValue(id: string, direction: "up" | "down"): Promise<FilterState> {
  await requireAdmin();
  const item = await db.filterValue.findUnique({ where: { id } });
  if (!item) return { error: "Not found." };
  const neighbor = await db.filterValue.findFirst({
    where: { groupId: item.groupId, order: direction === "up" ? { lt: item.order } : { gt: item.order } },
    orderBy: { order: direction === "up" ? "desc" : "asc" },
  });
  if (!neighbor) return { ok: true };
  await db.$transaction([
    db.filterValue.update({ where: { id: item.id }, data: { order: neighbor.order } }),
    db.filterValue.update({ where: { id: neighbor.id }, data: { order: item.order } }),
  ]);
  revalidateAdmin();
  revalidateStorefront();
  return { ok: true };
}

/* ── Product ↔ filter-value assignment ──────────────────────────────────── */

/** Replace a product's full set of filter-value assignments in one transaction. */
export async function updateProductFilters(productId: string, filterValueIds: string[]): Promise<FilterState> {
  await requireAdmin();
  await db.$transaction([
    db.productFilterValue.deleteMany({ where: { productId } }),
    db.productFilterValue.createMany({
      data: filterValueIds.map((filterValueId) => ({ productId, filterValueId })),
    }),
  ]);
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}`);
  revalidateStorefront();
  return { ok: true };
}
