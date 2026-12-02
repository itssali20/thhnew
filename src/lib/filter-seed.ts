import "server-only";
import { db } from "@/lib/db";

/**
 * Idempotent seed for the admin-managed product filter system + the indoor
 * Room (Space) and Style options requested for Indoor Lighting.
 *
 * Filter *options* are seeded so the admin has a starter set to manage. Only
 * genuinely-verified per-product data is auto-assigned: Finish (from each
 * product's real `finishes`) and Smart Compatible (from the real `smart`
 * flag). CCT, Color, Dimmable and Size assignments are intentionally left
 * empty, those values were removed as unverified (Task 11) and must be
 * assigned per-SKU from verified data via the admin panel.
 */

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const FILTER_SEED: { slug: string; name: string; values: string[] }[] = [
  {
    slug: "finish",
    name: "Finish",
    values: [
      "Matte Black", "Black", "Matte White", "White", "Gold", "Silver",
      "Brown", "Electroplated Gold", "Electroplated Black", "Sand Black",
      "Sand White", "Brass", "Bronze",
    ],
  },
  { slug: "color", name: "Color", values: ["Black", "White", "Gold", "Silver", "Brass", "Bronze", "Champagne"] },
  {
    slug: "cct",
    name: "Light Color / CCT",
    values: ["2700K", "3000K", "4000K", "5000K", "5CCT Selectable", "Tunable White", "RGBW", "RGBCW"],
  },
  { slug: "dimmable", name: "Dimmable", values: ["Dimmable", "Non-Dimmable"] },
  { slug: "smart", name: "Smart Compatible", values: ["Smart Compatible", "App Control", "Voice Control"] },
  { slug: "size", name: "Width / Size", values: ["Small", "Medium", "Large", "Extra Large"] },
];

// Indoor rooms requested for Indoor Lighting. Entryway / Kitchen Island /
// Dining Room already exist as Shop-by-Space entries from earlier work.
const INDOOR_ROOMS = ["Kitchen", "Kitchen Island", "Dining Room", "Living Room", "Bedroom", "Entryway", "Hallway"];
const INDOOR_STYLES = ["Modern", "Minimalist", "Contemporary", "Architectural"];

export type FilterSeedResult = {
  groupsCreated: number;
  valuesCreated: number;
  roomsCreated: number;
  stylesCreated: number;
  finishLinksCreated: number;
  smartLinksCreated: number;
};

export async function seedFiltersAndIndoorTaxonomy(): Promise<FilterSeedResult> {
  let groupsCreated = 0;
  let valuesCreated = 0;
  let roomsCreated = 0;
  let stylesCreated = 0;
  let finishLinksCreated = 0;
  let smartLinksCreated = 0;

  // ── 1. Filter groups + their values ──
  const finishValueIdByName = new Map<string, string>();
  let smartCompatibleValueId: string | null = null;

  let groupOrder = 0;
  for (const g of FILTER_SEED) {
    let group = await db.filterGroup.findUnique({ where: { slug: g.slug } });
    if (!group) {
      group = await db.filterGroup.create({ data: { name: g.name, slug: g.slug, order: groupOrder } });
      groupsCreated++;
    }
    groupOrder++;

    let valueOrder = 0;
    for (const valueName of g.values) {
      const valueSlug = slugify(valueName);
      let value = await db.filterValue.findUnique({
        where: { groupId_slug: { groupId: group.id, slug: valueSlug } },
      });
      if (!value) {
        value = await db.filterValue.create({
          data: { groupId: group.id, name: valueName, slug: valueSlug, order: valueOrder },
        });
        valuesCreated++;
      }
      valueOrder++;

      if (g.slug === "finish") finishValueIdByName.set(valueName, value.id);
      if (g.slug === "smart" && valueName === "Smart Compatible") smartCompatibleValueId = value.id;
    }
  }

  // ── 2. Indoor rooms (Space) ──
  let spaceOrder = await db.space.count();
  for (const name of INDOOR_ROOMS) {
    const slug = slugify(name);
    const existing = await db.space.findUnique({ where: { slug } });
    if (!existing) {
      await db.space.create({ data: { name, slug, order: spaceOrder } });
      roomsCreated++;
      spaceOrder++;
    }
  }

  // ── 3. Indoor styles (Style) ──
  let styleOrder = await db.style.count();
  for (const name of INDOOR_STYLES) {
    const slug = slugify(name);
    const existing = await db.style.findUnique({ where: { slug } });
    if (!existing) {
      await db.style.create({ data: { name, slug, order: styleOrder } });
      stylesCreated++;
      styleOrder++;
    }
  }

  // ── 4. Auto-assign the genuinely-verified facets ──
  const dbProducts = await db.product.findMany({ select: { id: true, finishes: true, smart: true } });

  for (const p of dbProducts) {
    // Finish, from the product's real finishes list.
    const finishes = Array.isArray(p.finishes)
      ? (p.finishes as { name?: string }[])
      : [];
    for (const f of finishes) {
      const valueId = f?.name ? finishValueIdByName.get(f.name) : undefined;
      if (!valueId) continue;
      const exists = await db.productFilterValue.findUnique({
        where: { productId_filterValueId: { productId: p.id, filterValueId: valueId } },
      });
      if (!exists) {
        await db.productFilterValue.create({ data: { productId: p.id, filterValueId: valueId } });
        finishLinksCreated++;
      }
    }

    // Smart Compatible, from the real smart flag.
    if (p.smart && smartCompatibleValueId) {
      const exists = await db.productFilterValue.findUnique({
        where: { productId_filterValueId: { productId: p.id, filterValueId: smartCompatibleValueId } },
      });
      if (!exists) {
        await db.productFilterValue.create({ data: { productId: p.id, filterValueId: smartCompatibleValueId } });
        smartLinksCreated++;
      }
    }
  }

  return { groupsCreated, valuesCreated, roomsCreated, stylesCreated, finishLinksCreated, smartLinksCreated };
}
