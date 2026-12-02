"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "./admin";
import { seedTaxonomyFromLegacyData, type TaxonomySeedResult } from "@/lib/taxonomy-seed";

export type TaxonomyState = { ok?: boolean; error?: string } | undefined;

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Every page that surfaces the live category/space/collection/style
 * taxonomy, in effect the whole storefront: <Header /> (nav + mega-menu)
 * and <Footer /> are rendered per-page (there's no shared root layout for
 * them, see app/layout.tsx), not just on "/" and "/collections", so a
 * revalidatePath("/") alone left every other page, /about, /kitchen-bath,
 * /products/[id], /account/*, etc., serving a stale nav until the next full
 * deploy. "/" with the "layout" type busts the root layout and everything
 * nested under it, i.e. every route in the app, so a new category/space/
 * collection/style shows up everywhere immediately, current pages and any
 * added later, with no per-page list to maintain (same idiom already used
 * for product edits, see revalidatePath("/products", "layout") in
 * actions/admin.ts).
 */
function revalidateStorefront() {
  revalidatePath("/", "layout");
}

/**
 * Import the legacy hardcoded categories/spaces/collections (and a starter
 * style list) plus every existing product's current assignments. Idempotent, 
 * safe to re-run any time; it only fills in what's missing.
 */
export async function runTaxonomySeed(): Promise<{ ok: true; result: TaxonomySeedResult } | { ok: false; error: string }> {
  await requireAdmin();
  const result = await seedTaxonomyFromLegacyData();
  revalidatePath("/admin/categories");
  revalidatePath("/admin/spaces");
  revalidatePath("/admin/collections");
  revalidatePath("/admin/styles");
  revalidateStorefront();
  return { ok: true, result };
}

/* ── CategoryNode (main / sub / child, arbitrary depth) ───────────────── */

export async function createCategoryNode(
  _prev: TaxonomyState,
  formData: FormData
): Promise<TaxonomyState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const parentId = String(formData.get("parentId") ?? "").trim() || null;
  if (!name) return { error: "Name is required." };

  const slug = slugify(name);
  const existing = await db.categoryNode.findUnique({ where: { slug } });
  if (existing) return { error: `"${name}" already exists.` };

  const siblingCount = await db.categoryNode.count({ where: { parentId } });
  await db.categoryNode.create({
    data: { name, slug, parentId, order: siblingCount },
  });

  revalidatePath("/admin/categories");
  revalidateStorefront();
  return { ok: true };
}

export async function updateCategoryNode(
  id: string,
  _prev: TaxonomyState,
  formData: FormData
): Promise<TaxonomyState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const parentId = String(formData.get("parentId") ?? "").trim() || null;
  if (!name) return { error: "Name is required." };
  if (parentId === id) return { error: "A category can't be its own parent." };

  await db.categoryNode.update({ where: { id }, data: { name, parentId } });
  revalidatePath("/admin/categories");
  revalidateStorefront();
  return { ok: true };
}

/** Set (or clear, passing "") the homepage tile photo for a category. */
export async function updateCategoryNodeImage(id: string, image: string): Promise<TaxonomyState> {
  await requireAdmin();
  await db.categoryNode.update({ where: { id }, data: { image: image || null } });
  revalidatePath("/admin/categories");
  revalidateStorefront();
  return { ok: true };
}

export async function toggleCategoryNodeActive(id: string, active: boolean): Promise<TaxonomyState> {
  await requireAdmin();
  await db.categoryNode.update({ where: { id }, data: { active } });
  revalidatePath("/admin/categories");
  revalidateStorefront();
  return { ok: true };
}

/** Deletes a category. Children are cascade-deleted (see schema onDelete: Cascade), the UI should warn before calling this if the node has children. */
export async function deleteCategoryNode(id: string): Promise<TaxonomyState> {
  await requireAdmin();
  await db.categoryNode.delete({ where: { id } });
  revalidatePath("/admin/categories");
  revalidateStorefront();
  return { ok: true };
}

export async function reorderCategoryNode(id: string, direction: "up" | "down"): Promise<TaxonomyState> {
  await requireAdmin();
  const node = await db.categoryNode.findUnique({ where: { id } });
  if (!node) return { error: "Not found." };

  const neighbor = await db.categoryNode.findFirst({
    where: {
      parentId: node.parentId,
      order: direction === "up" ? { lt: node.order } : { gt: node.order },
    },
    orderBy: { order: direction === "up" ? "desc" : "asc" },
  });
  if (!neighbor) return { ok: true }; // already at the boundary, no-op

  await db.$transaction([
    db.categoryNode.update({ where: { id: node.id }, data: { order: neighbor.order } }),
    db.categoryNode.update({ where: { id: neighbor.id }, data: { order: node.order } }),
  ]);
  revalidatePath("/admin/categories");
  revalidateStorefront();
  return { ok: true };
}

/* ── Space / Collection / Style, identical flat shape, one action set each ── */

/**
 * Space / Collection / Style are structurally identical Prisma models
 * (id/name/slug/order/active), these two helpers share the create/reorder
 * logic across all three delegates rather than tripling the code. `any` is
 * used deliberately here: Prisma's generated per-model types don't unify
 * across a union of delegates, but all three share the same runtime shape.
 */
async function createFlatTaxon(model: any, name: string): Promise<TaxonomyState> {
  if (!name) return { error: "Name is required." };
  const slug = slugify(name);
  const existing = await model.findUnique({ where: { slug } });
  if (existing) return { error: `"${name}" already exists.` };
  const count = await model.count();
  await model.create({ data: { name, slug, order: count } });
  return { ok: true };
}

async function reorderFlatTaxon(model: any, id: string, direction: "up" | "down"): Promise<TaxonomyState> {
  const item = await model.findUnique({ where: { id } });
  if (!item) return { error: "Not found." };
  const neighbor = await model.findFirst({
    where: { order: direction === "up" ? { lt: item.order } : { gt: item.order } },
    orderBy: { order: direction === "up" ? "desc" : "asc" },
  });
  if (!neighbor) return { ok: true };
  await db.$transaction([
    model.update({ where: { id: item.id }, data: { order: neighbor.order } }),
    model.update({ where: { id: neighbor.id }, data: { order: item.order } }),
  ]);
  return { ok: true };
}

export async function createSpace(_prev: TaxonomyState, formData: FormData): Promise<TaxonomyState> {
  await requireAdmin();
  const res = await createFlatTaxon(db.space, String(formData.get("name") ?? "").trim());
  if (res?.ok) {
    revalidatePath("/admin/spaces");
    revalidateStorefront();
  }
  return res;
}
export async function updateSpace(id: string, _prev: TaxonomyState, formData: FormData): Promise<TaxonomyState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };
  await db.space.update({ where: { id }, data: { name } });
  revalidatePath("/admin/spaces");
  revalidateStorefront();
  return { ok: true };
}
export async function toggleSpaceActive(id: string, active: boolean): Promise<TaxonomyState> {
  await requireAdmin();
  await db.space.update({ where: { id }, data: { active } });
  revalidatePath("/admin/spaces");
  revalidateStorefront();
  return { ok: true };
}
export async function deleteSpace(id: string): Promise<TaxonomyState> {
  await requireAdmin();
  await db.space.delete({ where: { id } });
  revalidatePath("/admin/spaces");
  revalidateStorefront();
  return { ok: true };
}
export async function reorderSpace(id: string, direction: "up" | "down"): Promise<TaxonomyState> {
  await requireAdmin();
  const res = await reorderFlatTaxon(db.space, id, direction);
  revalidatePath("/admin/spaces");
  revalidateStorefront();
  return res;
}

export async function createCollection(_prev: TaxonomyState, formData: FormData): Promise<TaxonomyState> {
  await requireAdmin();
  const res = await createFlatTaxon(db.collection, String(formData.get("name") ?? "").trim());
  if (res?.ok) {
    revalidatePath("/admin/collections");
    revalidateStorefront();
  }
  return res;
}
export async function updateCollection(id: string, _prev: TaxonomyState, formData: FormData): Promise<TaxonomyState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };
  await db.collection.update({ where: { id }, data: { name } });
  revalidatePath("/admin/collections");
  revalidateStorefront();
  return { ok: true };
}
export async function toggleCollectionActive(id: string, active: boolean): Promise<TaxonomyState> {
  await requireAdmin();
  await db.collection.update({ where: { id }, data: { active } });
  revalidatePath("/admin/collections");
  revalidateStorefront();
  return { ok: true };
}
export async function deleteCollection(id: string): Promise<TaxonomyState> {
  await requireAdmin();
  await db.collection.delete({ where: { id } });
  revalidatePath("/admin/collections");
  revalidateStorefront();
  return { ok: true };
}
export async function reorderCollection(id: string, direction: "up" | "down"): Promise<TaxonomyState> {
  await requireAdmin();
  const res = await reorderFlatTaxon(db.collection, id, direction);
  revalidatePath("/admin/collections");
  revalidateStorefront();
  return res;
}

export async function createStyle(_prev: TaxonomyState, formData: FormData): Promise<TaxonomyState> {
  await requireAdmin();
  const res = await createFlatTaxon(db.style, String(formData.get("name") ?? "").trim());
  if (res?.ok) {
    revalidatePath("/admin/styles");
    revalidateStorefront();
  }
  return res;
}
export async function updateStyle(id: string, _prev: TaxonomyState, formData: FormData): Promise<TaxonomyState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };
  await db.style.update({ where: { id }, data: { name } });
  revalidatePath("/admin/styles");
  revalidateStorefront();
  return { ok: true };
}
export async function toggleStyleActive(id: string, active: boolean): Promise<TaxonomyState> {
  await requireAdmin();
  await db.style.update({ where: { id }, data: { active } });
  revalidatePath("/admin/styles");
  revalidateStorefront();
  return { ok: true };
}
export async function deleteStyle(id: string): Promise<TaxonomyState> {
  await requireAdmin();
  await db.style.delete({ where: { id } });
  revalidatePath("/admin/styles");
  revalidateStorefront();
  return { ok: true };
}
export async function reorderStyle(id: string, direction: "up" | "down"): Promise<TaxonomyState> {
  await requireAdmin();
  const res = await reorderFlatTaxon(db.style, id, direction);
  revalidatePath("/admin/styles");
  revalidateStorefront();
  return res;
}

/* ── Product ↔ taxonomy assignment ─────────────────────────────────────── */

/**
 * Replace a product's full set of category/space/collection/style
 * assignments in one transaction. Called from the product edit form
 * alongside the existing scalar-field update.
 */
export async function updateProductTaxonomy(
  productId: string,
  data: { categoryIds: string[]; spaceIds: string[]; collectionIds: string[]; styleIds: string[] }
): Promise<TaxonomyState> {
  await requireAdmin();

  await db.$transaction([
    db.productCategory.deleteMany({ where: { productId } }),
    db.productSpace.deleteMany({ where: { productId } }),
    db.productCollection.deleteMany({ where: { productId } }),
    db.productStyle.deleteMany({ where: { productId } }),
    db.productCategory.createMany({
      data: data.categoryIds.map((categoryId) => ({ productId, categoryId })),
    }),
    db.productSpace.createMany({
      data: data.spaceIds.map((spaceId) => ({ productId, spaceId })),
    }),
    db.productCollection.createMany({
      data: data.collectionIds.map((collectionId) => ({ productId, collectionId })),
    }),
    db.productStyle.createMany({
      data: data.styleIds.map((styleId) => ({ productId, styleId })),
    }),
  ]);

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}`);
  revalidateStorefront();
  return { ok: true };
}
