import "server-only";
import { db } from "@/lib/db";

export type FilterValueOption = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
};

export type FilterGroupWithValues = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  values: FilterValueOption[];
};

/** Active filter groups with their active values, for the storefront facet UI. */
export async function getActiveFilterGroups(): Promise<FilterGroupWithValues[]> {
  const groups = await db.filterGroup.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
    include: {
      values: { where: { active: true }, orderBy: { order: "asc" } },
    },
  });
  return groups
    .map((g) => ({
      id: g.id,
      name: g.name,
      slug: g.slug,
      active: g.active,
      values: g.values.map((v) => ({ id: v.id, name: v.name, slug: v.slug, active: v.active })),
    }))
    .filter((g) => g.values.length > 0);
}

/** Every filter group with every value (incl. inactive), for the admin manager. */
export async function getAllFilterGroups(): Promise<FilterGroupWithValues[]> {
  const groups = await db.filterGroup.findMany({
    orderBy: { order: "asc" },
    include: { values: { orderBy: { order: "asc" } } },
  });
  return groups.map((g) => ({
    id: g.id,
    name: g.name,
    slug: g.slug,
    active: g.active,
    values: g.values.map((v) => ({ id: v.id, name: v.name, slug: v.slug, active: v.active })),
  }));
}

/**
 * Each product's assigned filter-value IDs, keyed by DB Product.slug (= the
 * static catalog product id). Used to filter the storefront grid by the
 * admin-assigned attribute facets. Only IDs are needed, the grid knows which
 * IDs belong to which group from the group structure.
 */
export async function getProductFilterMap(): Promise<Record<string, string[]>> {
  const products = await db.product.findMany({
    select: {
      slug: true,
      filterLinks: { select: { filterValueId: true } },
    },
  });
  const map: Record<string, string[]> = {};
  for (const p of products) {
    map[p.slug] = p.filterLinks.map((l) => l.filterValueId);
  }
  return map;
}

/** In-stock state per product slug, derived from real DB stock, powers the Availability facet. */
export async function getProductStockMap(): Promise<Record<string, boolean>> {
  const products = await db.product.findMany({ select: { slug: true, stock: true } });
  const map: Record<string, boolean> = {};
  for (const p of products) map[p.slug] = p.stock > 0;
  return map;
}
