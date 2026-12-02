import "server-only";
import { db } from "@/lib/db";
import { sizeFactor } from "@/lib/design/constants";
import type { SpaceAnalysis } from "@/lib/design/analyzer";

export type ProductLite = {
  id: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  category: string;
  subcategoryLabel: string;
};

export type Priority = "essential" | "recommended" | "premium";

export type DesignNeed = {
  key: string;
  zoneLabel: string;
  blurb: string;
  priority: Priority;
  quantity: number;
  candidates: ProductLite[]; // sorted cheapest → priciest
};

type NeedSpec = {
  key: string;
  label: string;
  blurb: string;
  priority: Priority;
  baseQty: number; // for Small (factor 1); scaled by project size
  match: (p: ProductLite) => boolean;
};

const contains = (hay: string, needle: string) =>
  hay.toLowerCase().includes(needle.toLowerCase());

// Maps an abstract lighting need → real products in the catalog. Resilient:
// a need with no matching products is simply dropped, so the system stays
// correct as the catalog grows (fans, smart, transformers, etc.).
const NEED_SPECS: Record<string, NeedSpec> = {
  wall: {
    key: "wall",
    label: "Wall & Façade Lighting",
    blurb: "Sconces and wall fixtures to sculpt architecture.",
    priority: "essential",
    baseQty: 2,
    match: (p) =>
      p.category === "outdoor" &&
      (contains(p.subcategoryLabel, "wall") || contains(p.name, "wall")),
  },
  path: {
    key: "path",
    label: "Path Lighting",
    blurb: "Low-level fixtures to guide and define walkways.",
    priority: "essential",
    baseQty: 4,
    match: (p) => contains(p.subcategoryLabel, "path") || contains(p.name, "path"),
  },
  spot: {
    key: "spot",
    label: "Spot & Accent Lighting",
    blurb: "Directional uplighting for trees, walls and features.",
    priority: "recommended",
    baseQty: 3,
    match: (p) => contains(p.subcategoryLabel, "spot") || contains(p.name, "spot"),
  },
  step: {
    key: "step",
    label: "Step & Deck Lighting",
    blurb: "Riser and hardscape lights for safe transitions.",
    priority: "recommended",
    baseQty: 4,
    match: (p) =>
      contains(p.subcategoryLabel, "step") ||
      contains(p.subcategoryLabel, "deck") ||
      contains(p.name, "step"),
  },
  garden: {
    key: "garden",
    label: "Landscape System & Garden",
    blurb: "Garden fixtures and a transformer-driven low-voltage system.",
    priority: "premium",
    baseQty: 1,
    match: (p) =>
      p.category === "landscape" &&
      (contains(p.subcategoryLabel, "garden") ||
        contains(p.name, "kit") ||
        contains(p.name, "transformer")),
  },
  flood: {
    key: "flood",
    label: "Flood & Security Lighting",
    blurb: "Wide, bright coverage for security and large façades.",
    priority: "recommended",
    baseQty: 2,
    match: (p) => contains(p.subcategoryLabel, "flood") || contains(p.name, "flood"),
  },
  bollard: {
    key: "bollard",
    label: "Bollard Lighting",
    blurb: "Architectural posts that mark drives, paths and entries.",
    priority: "recommended",
    baseQty: 4,
    match: (p) => contains(p.subcategoryLabel, "bollard") || contains(p.name, "bollard"),
  },
  fan: {
    key: "fan",
    label: "Ceiling Fans",
    blurb: "Outdoor-rated fans for comfort in covered living areas.",
    priority: "recommended",
    baseQty: 1,
    match: (p) => p.category === "fans" || contains(p.name, "fan"),
  },
  smart: {
    key: "smart",
    label: "Smart Controllers",
    blurb: "App- and voice-controlled hubs to run every scene.",
    priority: "recommended",
    baseQty: 1,
    match: (p) =>
      (p.category === "smart" || p.category === "power") &&
      (contains(p.name, "controller") || contains(p.name, "hub") || contains(p.subcategoryLabel, "control")),
  },
  plug: {
    key: "plug",
    label: "Smart Plugs",
    blurb: "Make existing fixtures and outlets app-controllable.",
    priority: "recommended",
    baseQty: 2,
    match: (p) => contains(p.name, "plug") || contains(p.subcategoryLabel, "plug"),
  },
  power: {
    key: "power",
    label: "Smart Power & Strips",
    blurb: "Weatherproof power distribution and smart strips.",
    priority: "premium",
    baseQty: 1,
    match: (p) =>
      p.category === "power" &&
      (contains(p.name, "strip") || contains(p.name, "power") || contains(p.subcategoryLabel, "power")),
  },
  holiday: {
    key: "holiday",
    label: "Permanent Holiday Lighting",
    blurb: "Year-round programmable eave lighting for any season.",
    priority: "premium",
    baseQty: 1,
    match: (p) =>
      contains(p.name, "holiday") ||
      contains(p.name, "permanent") ||
      contains(p.subcategoryLabel, "holiday"),
  },
  accessory: {
    key: "accessory",
    label: "Connectors & Cable",
    blurb: "Connectors, cable and accessories to complete the system.",
    priority: "premium",
    baseQty: 1,
    match: (p) =>
      contains(p.name, "connector") ||
      contains(p.name, "cable") ||
      contains(p.subcategoryLabel, "accessor"),
  },
};

/** Customer goals (Step 4) introduce product needs beyond the visible zones. */
const GOAL_NEEDS: Record<string, string[]> = {
  "Improve curb appeal": ["wall", "path"],
  "Landscape lighting": ["garden", "spot", "path"],
  "Security lighting": ["flood", "wall"],
  "Outdoor entertaining": ["fan", "wall"],
  "Holiday lighting": ["holiday"],
  "Smart home integration": ["smart", "plug", "power"],
  "Pool ambiance": ["spot", "garden"],
  "Pathway illumination": ["path", "bollard"],
  "Architectural lighting": ["wall", "spot"],
  "Backyard transformation": ["path", "spot", "garden", "fan"],
};

/** Style (Step 3) can imply a product family too. */
const STYLE_NEEDS: Record<string, string[]> = {
  "Smart RGB": ["smart"],
  "Holiday Lighting": ["holiday"],
  "Permanent Lighting": ["holiday"],
};

function styleRank(style: string | null, p: ProductLite): number {
  if (!style) return 0;
  const s = style.toLowerCase();
  const wantsRgb = s.includes("rgb") || s.includes("smart");
  const isRgb = contains(p.name, "rgb");
  if (wantsRgb && isRgb) return -1; // float style-matched products up
  return 0;
}

/**
 * Resolve the analysis into concrete product needs with scaled quantities.
 * Returns the de-duplicated set of needs the space calls for.
 */
export async function recommendProducts(
  analysis: SpaceAnalysis,
  opts: { projectSize: string | null; style: string | null; goals?: string[] }
): Promise<DesignNeed[]> {
  // Collect the unique need keys across all zones (Step 5/6 → 7).
  const needKeys = new Set<string>();
  for (const zone of analysis.zones) {
    for (const need of zone.needs) needKeys.add(need);
  }
  // Goals (Step 4) and style (Step 3) introduce needs the zones can't see, 
  // fans, smart controllers, holiday lighting, security floods, etc.
  for (const goal of opts.goals ?? []) {
    for (const need of GOAL_NEEDS[goal] ?? []) needKeys.add(need);
  }
  for (const need of STYLE_NEEDS[opts.style ?? ""] ?? []) needKeys.add(need);
  // If a landscape need exists, ensure the system/garden + accessories lines exist.
  if (needKeys.has("path") || needKeys.has("spot")) {
    needKeys.add("garden");
    needKeys.add("accessory");
  }
  if (needKeys.size === 0) needKeys.add("wall");

  const products = await db.product.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      image: true,
      price: true,
      category: true,
      subcategoryLabel: true,
    },
  });
  const catalog: ProductLite[] = products.map((p) => ({
    ...p,
    price: Number(p.price),
  }));

  const factor = sizeFactor(opts.projectSize);
  const needs: DesignNeed[] = [];

  for (const key of needKeys) {
    const spec = NEED_SPECS[key];
    if (!spec) continue;

    const candidates = catalog
      .filter(spec.match)
      .sort(
        (a, b) =>
          styleRank(opts.style, a) - styleRank(opts.style, b) || a.price - b.price
      );

    if (candidates.length === 0) continue; // not stocked yet, skip cleanly

    const quantity =
      spec.key === "garden" ? 1 : Math.max(1, Math.round(spec.baseQty * factor));

    needs.push({
      key: spec.key,
      zoneLabel: spec.label,
      blurb: spec.blurb,
      priority: spec.priority,
      quantity,
      candidates,
    });
  }

  // Stable order: essential → recommended → premium.
  const rank: Record<Priority, number> = { essential: 0, recommended: 1, premium: 2 };
  needs.sort((a, b) => rank[a.priority] - rank[b.priority]);

  return needs;
}
