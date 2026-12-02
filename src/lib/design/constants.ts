/**
 * Pure, client-safe constants for the Design My Space platform.
 * (Server-only logic lives in analyzer.ts / recommender.ts / budget.ts.)
 */

export const SPACE_TYPES = [
  "Patio",
  "Backyard",
  "Garden",
  "Entryway",
  "Driveway",
  "Front Yard",
  "Pool Area",
  "Outdoor Kitchen",
  "Pergola",
  "Deck",
  "Balcony",
  "Terrace",
  "Exterior Wall",
] as const;

export const PHOTO_ANGLES = ["Front View", "Side View", "Night View", "Aerial View"] as const;

export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
export const ACCEPTED_FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];
export const ACCEPTED_FILE_EXT = ".jpg,.jpeg,.png,.webp,.heic";
export const MAX_PHOTOS = 4;

export const PROJECT_TYPES = ["Residential", "Commercial"] as const;

export const PROPERTY_TYPES = [
  "Single Family Home",
  "Luxury Home",
  "Townhouse",
  "Condo",
  "Restaurant",
  "Hotel",
  "Office",
] as const;

/** Size drives the quantity multiplier in the recommender. */
export const PROJECT_SIZES = [
  { value: "Small", factor: 1 },
  { value: "Medium", factor: 1.6 },
  { value: "Large", factor: 2.4 },
  { value: "Estate", factor: 3.6 },
] as const;

export const BUDGET_RANGES = [
  { value: "Under $500", min: 0, max: 500 },
  { value: "$500 - $1,500", min: 500, max: 1500 },
  { value: "$1,500 - $5,000", min: 1500, max: 5000 },
  { value: "$5,000 - $15,000", min: 5000, max: 15000 },
  { value: "$15,000+", min: 15000, max: Infinity },
] as const;

export const STYLES = [
  "Modern",
  "Luxury Modern",
  "Contemporary",
  "Minimalist",
  "Coastal",
  "Mediterranean",
  "Tropical",
  "Farmhouse",
  "Industrial",
  "Smart RGB",
  "Holiday Lighting",
  "Permanent Lighting",
  "Custom Design",
] as const;

export const DESIGN_GOALS = [
  "Improve curb appeal",
  "Landscape lighting",
  "Security lighting",
  "Outdoor entertaining",
  "Holiday lighting",
  "Smart home integration",
  "Pool ambiance",
  "Pathway illumination",
  "Architectural lighting",
  "Backyard transformation",
] as const;

/** Step 12, public gallery categories an admin can file a design under. */
export const GALLERY_CATEGORIES = [
  "Luxury Patios",
  "Backyards",
  "Landscape Lighting",
  "Modern Homes",
  "Holiday Lighting",
  "Smart RGB Projects",
  "Outdoor Kitchens",
  "Pool Projects",
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export type SpaceType = (typeof SPACE_TYPES)[number];
export type ProjectSize = (typeof PROJECT_SIZES)[number]["value"];

export function sizeFactor(size: string | null | undefined): number {
  return PROJECT_SIZES.find((s) => s.value === size)?.factor ?? 1;
}

export function budgetCeiling(range: string | null | undefined): number {
  return BUDGET_RANGES.find((b) => b.value === range)?.max ?? Infinity;
}

/** The four AI design directions the platform offers (Step 6). */
export const DESIGN_DIRECTIONS = [
  {
    key: "luxury-modern",
    label: "Luxury Modern",
    tagline: "Architectural warm-white with crisp shadow lines.",
    temperature: "2700K warm white",
    accent: "#C9A96A",
  },
  {
    key: "warm-white-premium",
    label: "Warm White Premium",
    tagline: "Inviting, layered glow across every zone.",
    temperature: "3000K warm white",
    accent: "#E8C988",
  },
  {
    key: "smart-rgb",
    label: "Smart RGB",
    tagline: "App-controlled color scenes for any occasion.",
    temperature: "RGBCW full color",
    accent: "#7CA9E6",
  },
  {
    key: "holiday-ready",
    label: "Holiday Ready",
    tagline: "Permanent lighting that adapts season to season.",
    temperature: "RGB + warm white",
    accent: "#D98A8A",
  },
] as const;
