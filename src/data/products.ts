export type Category =
  | "outdoor"
  | "indoor"
  | "landscape"
  | "fans"
  | "smart"
  | "power"
  // Kitchen & Bath, a full department rather than a lighting category. Its
  // real taxonomy (Kitchen Sinks, Shower Systems, ...) lives in the
  // admin-managed CategoryNode tree so new categories can be added without a
  // code change; this enum value only exists because Product.category is a
  // required column every product row still has to satisfy.
  | "kitchenbath";

export type SpaceSlug =
  | "patio"
  | "garden"
  | "pool-area"
  | "driveway"
  | "walkway"
  | "entryway"
  | "outdoor-kitchen"
  | "backyard"
  | "kitchen-island"
  | "dining-room";

export type FeaturedTag =
  | "new-arrivals"
  | "best-sellers"
  | "premium"
  | "professional";

export interface Finish {
  name: string;
  color: string;
  /** Shown in place of the product's default photo whenever this color is selected. */
  image?: string;
  /** Shown in place of the product's default description whenever this color is selected. */
  description?: string;
}

export interface Spec {
  label: string;
  value: string;
}

export interface ProductStory {
  title: string;
  body: string;
  image: string;
  /** Falls back to "Learn the Process" / "/about/process" when unset. */
  buttonLabel?: string;
  buttonHref?: string;
}

/**
 * A selectable variation of a product (e.g. wattage or color engine). Each
 * carries its own hero media, an `image` for standard variants, or a `video`
 * for color-changing (RGB) variants. Variants marked `rgb` surface the product
 * (with its video) in the RGB collection.
 */
export interface ProductVariant {
  name: string;
  model?: string;
  /** Per-variant price. Falls back to the product's base price when omitted. */
  price?: number;
  /**
   * Added on top of the product's base price instead of replacing it, for
   * options priced as an upcharge ("+$1.99"). Ignored when `price` is set,
   * an absolute price always wins over a delta.
   */
  priceDelta?: number;
  /** Per-variant compare-at price, for a strikethrough on this option only. */
  comparePrice?: number;
  /** Per-variant SKU, shown on the product page and carried into the order. */
  sku?: string;
  /** Per-variant stock. When set, drives availability for this option alone. */
  stock?: number;
  image?: string;
  video?: string;
  rgb?: boolean;
  specs?: Spec[];
  /** Shown in place of the product's default description whenever this size is selected. */
  description?: string;
  /**
   * Admin-defined specification pairs for this exact option, e.g.
   * [{label:"Length", value:"100 ft"}, {label:"Gauge", value:"12/2"}].
   * The fields are per-product, not a fixed schema, so a cable, transformer
   * and connector each describe themselves in their own terms. Rendered into
   * the option's label (see variantLabel) and shown as its spec table.
   */
  attrs?: Spec[];
}

/**
 * The single value shown on the selectable button, e.g. "100 ft", "150W",
 * "Pack of 10". Deliberately just the one primary value, never the whole
 * specification set: the shopper picks a simple option, then reads the full
 * details in the specification panel below (see variantSpecs). Prefers the
 * admin's explicit `name`, falling back to the first attribute's value so a
 * variant is never rendered as a blank button.
 */
export function variantLabel(v: ProductVariant): string {
  const name = v.name?.trim();
  if (name) return name;
  const first = (v.attrs ?? []).map((a) => a.value.trim()).find(Boolean);
  return first ?? "";
}

/**
 * Full "Colour · Option" description of a chosen configuration, used where the
 * selection has to stand alone without the specification panel beside it, i.e.
 * the cart line, the order record, the confirmation email and the Zoho line
 * item. Includes the spec values so a picker in the warehouse can identify the
 * exact item from the line alone.
 */
export function variantOrderLabel(v: ProductVariant): string {
  const name = variantLabel(v);
  const values = (v.attrs ?? [])
    .map((a) => a.value.trim())
    .filter((val) => val && val.toLowerCase() !== name.toLowerCase());
  return values.length ? `${name} (${values.join(", ")})` : name;
}

/**
 * Re-base a catalog product's hardcoded variant prices onto an admin-set price.
 *
 * Several catalog products price each size individually (e.g. 12" $119,
 * 16" $139, 18" $149). Those absolute prices override the product's base
 * price, so editing the price in the admin panel changed nothing a customer
 * could see. Here each variant keeps its original difference from the catalog
 * base, shifted onto the new price, so a $119 -> $190 edit moves the sizes to
 * $190 / $210 / $220 rather than leaving them at the old figures.
 *
 * Returns the variants untouched when the admin hasn't set a price, when it
 * matches the catalog, or when no variant carries its own price.
 */
export function rebaseVariantPrices(
  variants: ProductVariant[] | undefined,
  catalogBasePrice: number,
  adminPrice: number | null | undefined
): ProductVariant[] | undefined {
  if (!variants?.length) return variants;
  if (adminPrice == null || adminPrice === catalogBasePrice) return variants;
  if (!variants.some((v) => v.price != null)) return variants;

  const delta = adminPrice - catalogBasePrice;
  return variants.map((v) =>
    v.price == null
      ? v
      : // Never let a downward edit push an option below zero.
        { ...v, price: Math.max(0, Math.round((v.price + delta) * 100) / 100) }
  );
}

export interface Product {
  id: string;
  name: string;
  /** THH branded naming: "THH Product Name" + SEO descriptor, e.g. name="Aurelia
   * Cylinder Wall Sconce", subtitle="5CCT + RGBCW Smart Outdoor Light". Shown
   * directly under the product name on the product page. */
  subtitle?: string;
  material: string;
  price: number;
  comparePrice?: number;
  /** One or two sentences, shown in product cards/grids and as a fallback SEO description. */
  shortDescription?: string;
  /** The full narrative description shown on the product page. */
  description?: string;
  /** Bulleted highlights shown as a distinct "Key Features" list on the product page. */
  keyFeatures?: string[];
  /** Product dimensions, shown in its own section. Blank until verified data is provided. */
  dimensions?: string;
  /** Installation guidance (mounting, wiring, junction box requirements, etc.). */
  installation?: string;
  /** "What's Included", box contents (fixture, mounting hardware, transformer, etc.). */
  whatsIncluded?: string[];
  /** Warranty terms specific to this product, shown alongside the site-wide warranty badge. */
  warranty?: string;
  /** Overrides the auto-generated <title> tag. Falls back to `${name}, THH Living`. */
  seoTitle?: string;
  /** Overrides the auto-generated meta description. Falls back to shortDescription/description. */
  seoDescription?: string;
  /** Primary image, local path under /public */
  image: string;
  gallery?: string[];
  /** Optional product video, shown as an extra tile in the product gallery. */
  video?: string;
  category: Category;
  subcategory: string;
  subcategoryLabel: string;
  spaces: SpaceSlug[];
  /** True for app/voice controllable products, surfaced in Smart Lighting */
  smart?: boolean;
  series?: string;
  model?: string;
  isNew?: boolean;
  bestSeller?: boolean;
  featured?: FeaturedTag[];
  finishes?: Finish[];
  /** Selectable variations (wattage / color engine). When present, the product
   * page shows a variant switcher that swaps the hero media per selection. */
  variants?: ProductVariant[];
  specs?: Spec[];
  story?: ProductStory;
  /**
   * Membership tier this product is scoped to. Meaning depends on
   * earlyAccess below:
   *  - earlyAccess true: an admin-only "not published yet" state, the
   *    product is invisible everywhere on the storefront (listings, search,
   *    direct link) to anyone below this tier, not merely locked. Only
   *    settable on admin-created products today, the static catalog has no
   *    runtime early-access data.
   *  - earlyAccess false/absent: unused, minTier is ignored.
   */
  minTier?: "MEMBER" | "PREFERRED" | "ELITE" | "BLACK_ELITE";
  /** See minTier above. Off ("Published") makes the product fully public
   * regardless of minTier, that's the admin's one-click "go live". */
  earlyAccess?: boolean;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  outdoor: "Outdoor Lighting",
  indoor: "Indoor Lighting",
  landscape: "Landscape Lighting",
  fans: "Ceiling Fans",
  smart: "Smart Lighting",
  power: "Power & Control",
  kitchenbath: "Kitchen & Bath",
};

export const SPACE_LABELS: Record<SpaceSlug, string> = {
  patio: "Patio",
  garden: "Garden",
  "pool-area": "Pool Area",
  driveway: "Driveway",
  walkway: "Walkway",
  entryway: "Entryway",
  "outdoor-kitchen": "Outdoor Kitchen",
  backyard: "Backyard",
  "kitchen-island": "Kitchen Island",
  "dining-room": "Dining Room",
};

const asset = (slug: string, file: string) => `/products/${slug}/${file}`;

export const products: Product[] = [
  // ─── Outdoor Lighting ─────────────────────────────────────
  {
    id: "tunable-led-cylinder-wall-sconce",
    name: "5CCT RGBCW Tunable LED Cylinder Wall Sconce",
    material: "Aluminum & Steel",
    price: 129,
    comparePrice: 169,
    description:
      "A modern up-and-down cylinder sconce that grazes any façade with two clean beams of light. Choose an 18W or 24W 5CCT-tunable white engine, or the full RGBCW color version for expressive scenes. Finished in durable matte black. 18W and 24W models are ETL/cETL listed and IP65 wet-location rated.",
    keyFeatures: [
      "Two-beam up-and-down design casts light both above and below",
      "Available in 18W or 24W 5CCT-tunable white, or a full RGBCW color engine",
      "18W and 24W models are ETL/cETL listed and IP65 wet-location rated",
      "Finished in durable matte black aluminum and steel",
    ],
    image: asset("tunable-led-cylinder-wall-sconce", "hero.png"),
    gallery: [
      asset("tunable-led-cylinder-wall-sconce", "18w.jpg"),
      asset("tunable-led-cylinder-wall-sconce", "24w.jpg"),
    ],
    category: "outdoor",
    subcategory: "wall-sconces",
    subcategoryLabel: "Wall Sconces",
    spaces: ["entryway", "patio", "backyard", "walkway"],
    series: "Cylinder Series",
    model: "JXL-BD90R18W",
    isNew: true,
    bestSeller: true,
    featured: ["new-arrivals", "best-sellers", "premium"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    variants: [
      {
        name: "18W · 5CCT",
        model: "JXL-BD90-R18W-5CCT",
        price: 129,
        image: asset("tunable-led-cylinder-wall-sconce", "18w.jpg"),
        // Only fields confirmed against the manufacturer spec sheet are kept here, 
        // all other technical values were unverified and have been removed pending
        // verified data (Task 11).
        specs: [
          { label: "IP Rating", value: "IP65 · Wet Location" },
          { label: "Lamp Life", value: "50,000 hrs" },
          { label: "Certification", value: "ETL · cETL" },
        ],
      },
      {
        name: "24W · 5CCT",
        model: "JXL-BD108-R24W-5CCT",
        price: 149,
        image: asset("tunable-led-cylinder-wall-sconce", "24w.jpg"),
        specs: [
          { label: "IP Rating", value: "IP65 · Wet Location" },
          { label: "Lamp Life", value: "36,000 hrs" },
          { label: "Certification", value: "ETL · cETL · FCC" },
        ],
      },
      {
        name: "RGBCW Color",
        model: "JXL-BD90R18W-RGBCW",
        price: 169,
        rgb: true,
      },
    ],
    story: {
      title: "Two Beams, One Clean Line",
      body: "The Cylinder throws a pair of opposing beams that graze the wall, a quiet architectural mark by day, a sculpted wash of light after dark. Pick the wattage your space needs, or the RGBCW engine when the moment calls for color.",
      image: asset("tunable-led-cylinder-wall-sconce", "18w.jpg"),
    },
  },

  {
    id: "bubble-glass-wall-sconce",
    name: "5CCT Bubble Glass Exterior Wall Sconce",
    material: "Aluminum & Hand-Poured Bubble Glass",
    price: 119,
    comparePrice: 149,
    description:
      "A perfect balance of modern architecture and timeless craft. Hand-poured bubble glass scatters a warm, sophisticated glow across any façade, while a 5CCT-selectable LED tunes the light from warm to daylight. Offered in three sizes, 12″, 16″ and 18″.",
    keyFeatures: [
      "Crafted with high-grade aluminum and hand-poured bubble glass, built to last.",
      "Wet-location rated to withstand rain, wind and harsh outdoor conditions.",
      "A soft 3000K glow creates an elegant atmosphere for any exterior space.",
    ],
    specs: [
      { label: "Material", value: "Aluminum + Bubble Glass" },
      { label: "Finish", value: "Matte Black" },
      { label: "Light Source", value: "Integrated LED" },
      { label: "Wattage", value: "12W · 800 lm" },
      { label: "Color Temp", value: "3000K Warm White" },
      { label: "Rating", value: "ETL · Wet Location" },
    ],
    image: asset("bubble-glass-wall-sconce", "alt-1.png"),
    gallery: [
      asset("bubble-glass-wall-sconce", "alt-1.png"),
      asset("bubble-glass-wall-sconce", "alt-2.png"),
      asset("bubble-glass-wall-sconce", "alt-3.png"),
    ],
    category: "outdoor",
    subcategory: "wall-sconces",
    subcategoryLabel: "Wall Sconces",
    spaces: ["entryway", "patio", "backyard"],
    series: "Bubble Glass Series",
    model: "JXL-BD16-BG20W-5CCT",
    bestSeller: true,
    featured: ["best-sellers", "premium"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    variants: [
      {
        name: '12" · 12W',
        model: "JXL-BD12WM-BG12W-5CCT",
        price: 119,
        image: asset("bubble-glass-wall-sconce", "12in.jpg"),
      },
      {
        name: '16" · 20W',
        model: "JXL-BD16-BG20W-5CCT",
        price: 139,
        image: asset("bubble-glass-wall-sconce", "16in.jpg"),
      },
      {
        name: '18" · 20W',
        model: "JXL-BD18-BG20W-5CCT",
        price: 149,
        image: asset("bubble-glass-wall-sconce", "18in.jpg"),
      },
    ],
    story: {
      title: "Light Caught in Glass",
      body: "Each bubble-glass panel is hand-poured, so no two fixtures scatter light in quite the same way. The 5CCT driver lets the same sconce read warm and intimate at a doorway, or crisp and architectural on a modern façade.",
      image: asset("bubble-glass-wall-sconce", "alt-2.png"),
    },
  },

  {
    id: "triangle-up-down-wall-lamp",
    name: "14-Inch Triangle Up & Down Wall Lamp",
    material: "Die-Cast Aluminum",
    price: 149,
    description:
      "A 14-inch sculptural up-and-down wall lamp. The triangular profile throws two crisp beams along the wall, defining architecture with a strong contemporary silhouette. 22W with 5CCT-selectable white.",
    keyFeatures: [
      "Sculptural triangular profile throws two crisp up-and-down beams",
      "22W integrated LED with 5CCT-selectable white",
      "Die-cast aluminum construction in matte black",
      "14-inch scale suited to entryways, patios and driveways",
    ],
    image: asset("triangle-up-down-wall-lamp", "alt-1.png"),
    gallery: [
      asset("triangle-up-down-wall-lamp", "alt-1.png"),
      asset("triangle-up-down-wall-lamp", "alt-2.png"),
      asset("triangle-up-down-wall-lamp", "alt-3.png"),
    ],
    category: "outdoor",
    subcategory: "wall-lights",
    subcategoryLabel: "Wall Lights",
    spaces: ["entryway", "patio", "driveway"],
    series: "Triangle Series",
    model: "JXL-BD14-T22W-5CCT",
    isNew: true,
    featured: ["new-arrivals"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    story: {
      title: "Geometry in Light",
      body: "The triangular housing was drawn to cast two clean, opposing beams, a strong architectural mark by day and a dramatic wash of light after dark.",
      image: asset("triangle-up-down-wall-lamp", "alt-2.png"),
    },
  },

  {
    id: "8-inch-wall-light",
    name: "8-Inch J-Box Wall Light",
    material: "Die-Cast Aluminum",
    price: 99,
    description:
      "A compact 8-inch wall light that mounts directly to a standard 4-inch J-box. Triac-dimmable with 5CCT-selectable white, effortless to install, refined to look at.",
    keyFeatures: [
      "Mounts directly to a standard 4-inch J-box for a fast retrofit install",
      "Triac-dimmable with 5CCT-selectable white",
      "Compact 8-inch die-cast aluminum housing in matte black",
    ],
    image: asset("8-inch-wall-light", "alt-1.png"),
    gallery: [
      asset("8-inch-wall-light", "alt-1.png"),
      asset("8-inch-wall-light", "alt-2.png"),
      asset("8-inch-wall-light", "alt-3.png"),
      asset("8-inch-wall-light", "alt-4.png"),
      asset("8-inch-wall-light", "alt-5.png"),
    ],
    category: "outdoor",
    subcategory: "wall-lights",
    subcategoryLabel: "Wall Lights",
    spaces: ["entryway", "patio", "walkway"],
    series: "Essential Series",
    model: "JXL-BD08-SM12W-5CCT",
    bestSeller: true,
    featured: ["best-sellers", "professional"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    story: {
      title: "Quiet, Capable, Complete",
      body: "Engineered to retrofit straight onto an existing J-box, the 8-inch wall light brings tunable, dimmable architectural light to any entry or path in minutes.",
      image: asset("8-inch-wall-light", "alt-2.png"),
    },
  },

  // ─── Landscape Lighting ───────────────────────────────────
  {
    id: "landscape-spot-light-12w",
    name: "12W RGBW Landscape Spot Light",
    material: "Die-Cast Aluminum",
    price: 89,
    description:
      "Directional accent lighting for trees, sculpture and architecture. Choose warm 5CCT white or the full RGBW color engine with Tuya app + voice control and music sync. A 180° adjustable head sculpts any scene. The RGBW model is IP65 rated for low-voltage outdoor use.",
    keyFeatures: [
      "180° adjustable head for precise directional accent lighting",
      "Choose 5CCT-selectable warm white or the full RGBW color engine",
      "RGBW model pairs with the Tuya app for voice control and music sync",
      "RGBW model is IP65 rated for low-voltage outdoor use",
    ],
    image: asset("landscape-spot-light-12w", "hero.jpg"),
    gallery: [
      asset("landscape-spot-light-12w", "1.jpg"),
      asset("landscape-spot-light-12w", "2.jpg"),
    ],
    category: "landscape",
    subcategory: "spot-lights",
    subcategoryLabel: "Spot Lights",
    spaces: ["garden", "backyard", "driveway"],
    smart: true,
    series: "Spot Series",
    model: "JXL-HW-D08",
    isNew: true,
    bestSeller: true,
    featured: ["best-sellers", "professional"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    variants: [
      {
        name: "5CCT White",
        model: "JXL-HW-D08-5CCT",
        price: 89,
        image: asset("landscape-spot-light-12w", "5cct.jpg"),
      },
      {
        name: "RGBW Color",
        model: "JXL-HW-D08-RGBW",
        price: 109,
        image: asset("landscape-spot-light-12w", "rgbw.jpg"),
        rgb: true,
        // Only fields confirmed against the manufacturer spec sheet are kept, 
        // all other technical values were unverified and have been removed
        // pending verified data (Task 11).
        specs: [
          { label: "IP Rating", value: "IP65 · Wet Location" },
          { label: "Certification", value: "ETL · cETL" },
        ],
      },
    ],
    story: {
      title: "Sculpting With Light",
      body: "Aim it up a specimen tree, graze a wall, or wash a hedge, the 180° head and full RGBW engine let a single fixture shape the entire mood of a garden after dark.",
      image: asset("landscape-spot-light-12w", "1.jpg"),
    },
  },

  {
    id: "landscape-path-light",
    name: "Landscape Path Light",
    material: "Die-Cast Aluminum",
    price: 129,
    description:
      "A low-profile path luminaire that guides without intruding. The shrouded head casts a precise downward ring of warm light to define walkways and borders after dark. Low-voltage, built to disappear by day and emerge at dusk.",
    keyFeatures: [
      "Shrouded head casts a precise downward ring of light to define walkways",
      "Low-profile design, built to disappear by day and emerge at dusk",
      "Low-voltage die-cast aluminum construction in matte black",
    ],
    image: asset("landscape-path-light", "hero.jpg"),
    gallery: [
      asset("landscape-path-light", "1.jpg"),
      asset("landscape-path-light", "2.jpg"),
      asset("landscape-path-light", "3.jpg"),
    ],
    category: "landscape",
    subcategory: "path-lights",
    subcategoryLabel: "Path Lights",
    spaces: ["walkway", "garden", "driveway"],
    series: "Path Series",
    model: "JXL-HW-D02",
    bestSeller: true,
    featured: ["best-sellers", "professional"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    story: {
      title: "The Invisible Guide",
      body: "Designed to disappear in daylight and emerge only at dusk, the path light's shrouded optic keeps glare off the eye and light on the ground where it belongs.",
      image: asset("landscape-path-light", "1.jpg"),
    },
  },

  {
    id: "landscape-lighting-kit",
    name: "Outdoor Landscape Lighting Kit with Transformer",
    material: "Die-Cast Aluminum",
    price: 299,
    comparePrice: 359,
    description:
      "A complete six-light low-voltage system with transformer and cable. Choose 5CCT-selectable white or the full RGBW color engine, everything needed to light a garden in one box, installable in an afternoon.",
    keyFeatures: [
      "Complete six-light low-voltage system with transformer and cable included",
      "Choose 5CCT-selectable white or the full RGBW color engine",
      "Everything needed to light a garden, installable in an afternoon",
    ],
    image: asset("landscape-lighting-kit", "alt-1.png"),
    gallery: [
      asset("landscape-lighting-kit", "alt-1.png"),
      asset("landscape-lighting-kit", "alt-3.png"),
      asset("landscape-lighting-kit", "alt-5.png"),
      asset("landscape-lighting-kit", "alt-6.png"),
    ],
    category: "landscape",
    subcategory: "garden-lights",
    subcategoryLabel: "Garden Lights",
    spaces: ["garden", "backyard", "walkway"],
    series: "Complete Series",
    model: "JXL-HW-D07-6PK",
    isNew: true,
    featured: ["premium", "professional"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    variants: [
      {
        name: "5CCT · 6-Pack",
        model: "JXL-HW-D07-5CCT-6PK",
        price: 299,
        image: asset("landscape-lighting-kit", "5cct.jpg"),
      },
      {
        name: "RGBW · 6-Pack",
        model: "JXL-HW-D07-RGBW-6PK",
        price: 349,
        image: asset("landscape-lighting-kit", "rgbw.jpg"),
        rgb: true,
      },
    ],
    story: {
      title: "A Garden, Lit From the Box",
      body: "Six matched fixtures, a transformer and the cable to join them, a complete landscape system designed to be installed in an afternoon and enjoyed for years.",
      image: asset("landscape-lighting-kit", "alt-3.png"),
    },
  },

  {
    id: "rotatable-step-light",
    name: "Rotatable Step & Hardscape Light",
    material: "Die-Cast Aluminum",
    price: 79,
    description:
      "A rotatable step and hardscape light in 7-inch and 12-inch lengths, offered in 5CCT white or full RGBCW color. The adjustable head directs a precise wash exactly where it's needed, tucked beneath caps, steps and seat walls.",
    keyFeatures: [
      "Rotatable head directs a precise wash exactly where it's needed",
      "Offered in 7-inch and 12-inch lengths",
      "Choose 5CCT-selectable white or a full RGBCW color engine",
      "Built for hardscape use beneath caps, steps and seat walls",
    ],
    image: asset("rotatable-step-light", "alt-1.png"),
    gallery: [
      asset("rotatable-step-light", "alt-1.png"),
      asset("rotatable-step-light", "alt-2.png"),
      asset("rotatable-step-light", "alt-3.png"),
      asset("rotatable-step-light", "alt-4.png"),
    ],
    category: "outdoor",
    subcategory: "deck-step-lights",
    subcategoryLabel: "Deck & Step Lights",
    spaces: ["patio", "pool-area", "backyard"],
    series: "Hardscape Series",
    model: "JXL-ST07",
    bestSeller: true,
    featured: ["best-sellers"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    variants: [
      {
        name: '7" · 5CCT',
        model: "JXL-ST07-5CCT",
        price: 79,
        image: asset("rotatable-step-light", "7in-5cct.jpg"),
      },
      {
        name: '7" · RGBCW',
        model: "JXL-ST07-RGBCW",
        price: 99,
        image: asset("rotatable-step-light", "7in-rgbcw.jpg"),
        rgb: true,
      },
      {
        name: '12" · 5CCT',
        model: "JXL-ST12-5CCT",
        price: 99,
        image: asset("rotatable-step-light", "12in.jpg"),
      },
    ],
    story: {
      title: "The Edge, Defined",
      body: "Tucked beneath caps, steps and seat walls, the rotatable head lets you aim a clean wash across stone and masonry, color for occasions, warm white for every night.",
      image: asset("rotatable-step-light", "alt-3.png"),
    },
  },

  {
    id: "modern-wall-fixture-rgbcw",
    name: "Modern RGBCW Outdoor Wall Fixture",
    material: "Die-Cast Aluminum",
    price: 139,
    description:
      "A contemporary up-and-down wall fixture with 5CCT-tunable white and a full RGBCW color option. Architectural by day, expressive by night, offered as 12″/15W, 14″/22W, or the RGBCW color engine.",
    keyFeatures: [
      "Contemporary up-and-down beam design for architectural wall lighting",
      "Available as 12-inch/15W, 14-inch/22W, or a full RGBCW color engine",
      "5CCT-tunable white adjusts from warm to daylight",
      "Die-cast aluminum construction in matte black",
    ],
    image: asset("modern-wall-fixture-rgbcw", "alt-1.png"),
    gallery: [
      asset("modern-wall-fixture-rgbcw", "alt-1.png"),
      asset("modern-wall-fixture-rgbcw", "alt-2.png"),
      asset("modern-wall-fixture-rgbcw", "alt-3.png"),
      asset("modern-wall-fixture-rgbcw", "alt-4.png"),
      asset("modern-wall-fixture-rgbcw", "alt-5.png"),
      asset("modern-wall-fixture-rgbcw", "alt-6.png"),
    ],
    category: "outdoor",
    subcategory: "wall-lights",
    subcategoryLabel: "Wall Lights",
    spaces: ["patio", "entryway", "backyard"],
    series: "Modern Design Series",
    model: "JXL-BD14-WM22W",
    isNew: true,
    bestSeller: true,
    featured: ["new-arrivals", "best-sellers", "premium"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    variants: [
      {
        name: '12" · 15W',
        model: "JXL-BD12-WM15W-5CCT",
        price: 129,
        image: asset("modern-wall-fixture-rgbcw", "12in-15w.jpg"),
      },
      {
        name: '14" · 22W',
        model: "JXL-BD14-WM22W-5CCT",
        price: 149,
        image: asset("modern-wall-fixture-rgbcw", "14in-22w.jpg"),
      },
      {
        name: "RGBCW Color",
        model: "JXL-BD14-WM22W-RGBCW",
        price: 169,
        image: asset("modern-wall-fixture-rgbcw", "rgbcw.jpg"),
        rgb: true,
      },
    ],
    story: {
      title: "Two Beams, Endless Scenes",
      body: "Crisp up-and-down beams define the wall plane while the RGBCW engine lets the fixture shift from a warm welcome to full color for an occasion.",
      image: asset("modern-wall-fixture-rgbcw", "alt-3.png"),
    },
  },

  {
    id: "modern-linear-wall-light-rgbcw",
    name: "Modern Linear RGBCW Wall Light",
    material: "Extruded Aluminum",
    price: 149,
    description:
      "A horizontal band of light for the modern exterior. The Linear delivers an unbroken wash of 5CCT-selectable white across its full length, in 24″ or 36″, plus a 24″ RGBCW color option.",
    keyFeatures: [
      "Unbroken horizontal wash of light across the fixture's full length",
      "Offered in 24-inch or 36-inch, plus a 24-inch RGBCW color option",
      "5CCT-selectable white for everyday use",
      "Extruded aluminum construction in matte black",
    ],
    image: asset("modern-linear-wall-light-rgbcw", "alt-2.png"),
    gallery: [
      asset("modern-linear-wall-light-rgbcw", "alt-1.jpg"),
      asset("modern-linear-wall-light-rgbcw", "alt-2.png"),
      asset("modern-linear-wall-light-rgbcw", "alt-3.png"),
      asset("modern-linear-wall-light-rgbcw", "alt-4.png"),
      asset("modern-linear-wall-light-rgbcw", "alt-5.jpg"),
    ],
    category: "outdoor",
    subcategory: "wall-lights",
    subcategoryLabel: "Wall Lights",
    spaces: ["patio", "outdoor-kitchen", "backyard"],
    series: "Linear Series",
    model: "JXL-BD24-AM24W",
    isNew: true,
    featured: ["new-arrivals", "premium"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    variants: [
      {
        name: '24" · 5CCT',
        model: "JXL-BD24-AM24W-5CCT",
        price: 149,
        image: asset("modern-linear-wall-light-rgbcw", "24in.jpg"),
      },
      {
        name: '24" · RGBCW',
        model: "JXL-BD24-AM20W-RGBCW",
        price: 169,
        image: asset("modern-linear-wall-light-rgbcw", "rgbcw.jpg"),
        rgb: true,
      },
      {
        name: '36" · 5CCT',
        model: "JXL-BD36-AM24W-5CCT",
        price: 179,
        image: asset("modern-linear-wall-light-rgbcw", "36in.jpg"),
      },
    ],
    story: {
      title: "The Discipline of the Line",
      body: "A single horizontal gesture of light, engineered to read as architecture rather than fixture. Selectable white for everyday, full color when the moment calls for it.",
      image: asset("modern-linear-wall-light-rgbcw", "alt-3.png"),
    },
  },

  {
    id: "linear-wall-fixture",
    name: "5CCT Tunable Linear Wall Fixture",
    material: "Extruded Aluminum",
    price: 159,
    description:
      "A clean, dimmable linear wall fixture with 5CCT-selectable white, offered up to 48 inches for a continuous architectural ribbon of light. The 18″ model adds a built-in dusk-to-dawn photocell for automatic nightly operation.",
    keyFeatures: [
      "Continuous architectural ribbon of light, offered up to 48 inches",
      "5CCT-selectable white, fully dimmable",
      "18-inch model includes a built-in dusk-to-dawn photocell for automatic nightly operation",
      "Extruded aluminum construction in matte black",
    ],
    image: asset("linear-wall-fixture", "alt-1.png"),
    gallery: [
      asset("linear-wall-fixture", "alt-1.png"),
      asset("linear-wall-fixture", "alt-2.png"),
      asset("linear-wall-fixture", "alt-3.png"),
      asset("linear-wall-fixture", "alt-4.png"),
      asset("linear-wall-fixture", "alt-5.png"),
      asset("linear-wall-fixture", "alt-6.png"),
    ],
    category: "outdoor",
    subcategory: "wall-lights",
    subcategoryLabel: "Wall Lights",
    spaces: ["patio", "entryway", "outdoor-kitchen"],
    series: "Linear Series",
    model: "JXL-BD24-BM24W-5CCT",
    featured: ["professional", "premium"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    variants: [
      {
        name: '18" · Dusk-to-Dawn',
        model: "JXL-BD18-BM24W-D2D",
        price: 149,
        image: asset("linear-wall-fixture", "18in.jpg"),
      },
      {
        name: '24" · 5CCT',
        model: "JXL-BD24-BM24W-5CCT",
        price: 159,
        image: asset("linear-wall-fixture", "24in.jpg"),
      },
      {
        name: '48" · 5CCT',
        model: "JXL-BD48-BM24W-5CCT",
        price: 199,
        image: asset("linear-wall-fixture", "48in.jpg"),
      },
    ],
    story: {
      title: "An Unbroken Ribbon",
      body: "Refined to a single seamless line, the Linear fixture scales to 48 inches without a visible joint, designed to light a long façade or passage as one continuous gesture.",
      image: asset("linear-wall-fixture", "alt-3.png"),
    },
  },

  // ─── Cordless Table Lamps ─────────────────────────────────
  {
    id: "cordless-pinnacle-table-lamp",
    name: "Pinnacle Cordless LED Table Lamp",
    material: "Aluminum Alloy",
    price: 119,
    comparePrice: 149,
    description:
      "A slender aluminum column crowned by a crisp conical cap, the Pinnacle brings sculptural restraint to any table, indoors or on a covered patio. Fully cordless and rechargeable, with touch-sensitive stepless dimming and a tri-color LED that shifts from warm amber to cool white at a tap.",
    keyFeatures: [
      "Fully cordless and rechargeable, no outlet required",
      "Touch-sensitive stepless dimming",
      "Tri-color LED shifts from warm amber to cool white at a tap",
      "Slender aluminum alloy column in Gold, Black or White",
    ],
    image: asset("cordless-pinnacle-table-lamp", "hero.jpg"),
    gallery: [
      asset("cordless-pinnacle-table-lamp", "1.jpg"),
      asset("cordless-pinnacle-table-lamp", "2.jpg"),
      asset("cordless-pinnacle-table-lamp", "3.jpg"),
      asset("cordless-pinnacle-table-lamp", "4.jpg"),
      asset("cordless-pinnacle-table-lamp", "5.jpg"),
    ],
    category: "outdoor",
    subcategory: "cordless-table-lamps",
    subcategoryLabel: "Cordless Table Lamps",
    spaces: ["patio", "backyard", "entryway"],
    series: "Cordless Table Lamp Series",
    model: "CX-8016",
    isNew: true,
    bestSeller: true,
    featured: ["new-arrivals", "best-sellers"],
    finishes: [
      { name: "Gold", color: "#C9A227" },
      { name: "Black", color: "#1C1C1A" },
      { name: "White", color: "#F5F1E8" },
    ],
  },
  {
    id: "cordless-column-table-lamp",
    name: "Column Cordless LED Table Lamp",
    material: "Aluminum Alloy",
    price: 109,
    comparePrice: 139,
    description:
      "A calm, architectural silhouette, a square cap and matching square base joined by a slim column, standing 37cm tall. The Column casts a soft 3000K warm glow, dims by touch, and runs cordless for up to 20 hours on a charge. Equally at home on a nightstand or an alfresco dinner table.",
    keyFeatures: [
      "Cordless operation with up to 20 hours of runtime per charge",
      "Soft 3000K warm white glow, dims by touch",
      "Architectural square cap and base joined by a slim column, 37cm tall",
      "Aluminum alloy construction in Matte Black, Matte White or Brown",
    ],
    image: asset("cordless-column-table-lamp", "hero.jpg"),
    category: "outdoor",
    subcategory: "cordless-table-lamps",
    subcategoryLabel: "Cordless Table Lamps",
    spaces: ["patio", "backyard", "outdoor-kitchen", "entryway"],
    series: "Cordless Table Lamp Series",
    model: "CX-8019",
    isNew: true,
    featured: ["new-arrivals"],
    finishes: [
      { name: "Matte Black", color: "#1C1C1A" },
      { name: "Matte White", color: "#EDE8DE" },
      { name: "Brown", color: "#5A4632" },
    ],
  },
  {
    id: "cordless-flute-table-lamp",
    name: "Flute Cordless LED Table Lamp",
    material: "Aluminum Alloy",
    price: 115,
    comparePrice: 145,
    description:
      "A gently flared shade rises from a slim stem and square base, softening its warm 3000K light like a classic bedside lamp reimagined without a cord. Touch-sensitive stepless dimming and a rechargeable battery make the Flute effortless to move from room to terrace.",
    keyFeatures: [
      "Gently flared shade softens its warm 3000K light",
      "Touch-sensitive stepless dimming",
      "Cordless and rechargeable for easy placement anywhere",
      "Aluminum alloy construction in Matte Black or Matte White",
    ],
    image: asset("cordless-flute-table-lamp", "hero.jpg"),
    gallery: [
      asset("cordless-flute-table-lamp", "1.jpg"),
      asset("cordless-flute-table-lamp", "2.png"),
    ],
    category: "outdoor",
    subcategory: "cordless-table-lamps",
    subcategoryLabel: "Cordless Table Lamps",
    spaces: ["patio", "backyard", "entryway"],
    series: "Cordless Table Lamp Series",
    model: "CX-8027",
    isNew: true,
    featured: ["new-arrivals"],
    finishes: [
      { name: "Matte Black", color: "#1C1C1A" },
      { name: "Matte White", color: "#EDE8DE" },
    ],
  },
  {
    id: "cordless-disc-table-lamp",
    name: "Disc Cordless LED Table Lamp",
    material: "Aluminum Alloy",
    price: 129,
    comparePrice: 169,
    description:
      "A sculptural flat disc floats atop a slim stem and weighted base, a study in quiet, light-luxury geometry. The electroplated finish catches the light long after it's switched off, while a tri-color LED and touch-sensitive dimming tune the glow to the moment.",
    keyFeatures: [
      "Sculptural flat disc silhouette on a slim stem and weighted base",
      "Electroplated finish catches the light even when switched off",
      "Tri-color LED with touch-sensitive dimming",
      "Cordless and rechargeable in Electroplated Gold or Black",
    ],
    image: asset("cordless-disc-table-lamp", "hero.jpg"),
    gallery: [
      asset("cordless-disc-table-lamp", "1.jpg"),
      asset("cordless-disc-table-lamp", "2.jpg"),
    ],
    category: "outdoor",
    subcategory: "cordless-table-lamps",
    subcategoryLabel: "Cordless Table Lamps",
    spaces: ["patio", "backyard", "entryway"],
    series: "Cordless Table Lamp Series",
    model: "CX-8063",
    isNew: true,
    featured: ["new-arrivals", "premium"],
    finishes: [
      { name: "Electroplated Gold", color: "#C9A227" },
      { name: "Electroplated Black", color: "#2B2B2B" },
    ],
  },
  {
    id: "cordless-crystal-lantern-lamp",
    name: "Crystal Lantern Cordless LED Table Lamp",
    material: "Aluminum Alloy & Faceted Crystal",
    price: 159,
    comparePrice: 199,
    description:
      "A faceted crystal core suspended in a slender metal frame with a carry handle, the Crystal Lantern brings a jewel-box glow to any surface. Cordless and rechargeable, with tri-color light and touch dimming, it moves freely from dinner table to nightstand to garden bench.",
    keyFeatures: [
      "Faceted crystal core suspended in a slender metal frame",
      "Built-in carry handle for moving it from table to bench",
      "Cordless and rechargeable with tri-color light and touch dimming",
      "Available in Gold, Silver or Black",
    ],
    image: asset("cordless-crystal-lantern-lamp", "hero.jpg"),
    gallery: [
      asset("cordless-crystal-lantern-lamp", "1.jpg"),
      asset("cordless-crystal-lantern-lamp", "2.jpg"),
      asset("cordless-crystal-lantern-lamp", "3.jpg"),
    ],
    category: "outdoor",
    subcategory: "cordless-table-lamps",
    subcategoryLabel: "Cordless Table Lamps",
    spaces: ["patio", "backyard", "outdoor-kitchen"],
    series: "Cordless Table Lamp Series",
    model: "CX-8064",
    isNew: true,
    bestSeller: true,
    featured: ["new-arrivals", "premium"],
    finishes: [
      { name: "Gold", color: "#C9A227" },
      { name: "Silver", color: "#C7C7C7" },
      { name: "Black", color: "#1C1C1A" },
    ],
  },
  {
    id: "cordless-wick-table-lamp",
    name: "Wick Cordless LED Table Lamp",
    material: "Aluminum Alloy",
    price: 109,
    comparePrice: 139,
    description:
      "Inspired by a candle's wick, a slim lit tip rises from a shallow dish base with a delicate ring handle. The Wick is pure atmosphere, a warm 3000K flicker of light you can carry by its loop from table to bedside. Cordless, rechargeable and touch-dimmable.",
    keyFeatures: [
      "Candle-inspired silhouette with a slim lit tip and shallow dish base",
      "Delicate ring handle for carrying it from room to room",
      "Warm 3000K glow, cordless, rechargeable and touch-dimmable",
      "Available in Gold, Silver or Black",
    ],
    image: asset("cordless-wick-table-lamp", "hero.jpg"),
    category: "outdoor",
    subcategory: "cordless-table-lamps",
    subcategoryLabel: "Cordless Table Lamps",
    spaces: ["patio", "backyard", "entryway"],
    series: "Cordless Table Lamp Series",
    model: "CX-8075",
    isNew: true,
    featured: ["new-arrivals"],
    finishes: [
      { name: "Gold", color: "#C9A227" },
      { name: "Silver", color: "#C7C7C7" },
      { name: "Black", color: "#1C1C1A" },
    ],
  },
  {
    id: "cordless-classic-table-lamp",
    name: "Classic Cordless LED Table Lamp",
    material: "Aluminum",
    price: 139,
    comparePrice: 179,
    description:
      "The timeless tapered-shade table lamp, freed from its cord. A generous 5200mAh battery and a magnetic charging base make the Classic effortless to live with, set it down anywhere, lift it to recharge on its dock. Warm 3000K light for indoors or a covered patio.",
    keyFeatures: [
      "Timeless tapered-shade silhouette, freed from its cord",
      "5200mAh battery with a magnetic charging dock",
      "Warm 3000K light for indoors or a covered patio",
      "Aluminum construction in Sand Black or Sand White",
    ],
    image: asset("cordless-classic-table-lamp", "hero.jpg"),
    category: "outdoor",
    subcategory: "cordless-table-lamps",
    subcategoryLabel: "Cordless Table Lamps",
    spaces: ["patio", "backyard", "outdoor-kitchen", "entryway"],
    series: "Cordless Table Lamp Series",
    model: "CX-8007",
    isNew: true,
    bestSeller: true,
    featured: ["new-arrivals", "best-sellers"],
    finishes: [
      { name: "Sand Black", color: "#2B2B29" },
      { name: "Sand White", color: "#EDE8DE" },
    ],
  },
  {
    id: "cordless-flute-magnetic-table-lamp",
    name: "Flute Magnetic Cordless LED Table Lamp",
    material: "Aluminum",
    price: 125,
    comparePrice: 155,
    description:
      "The flared-shade Flute in its magnetic edition, a larger 5200mAh cell and a magnetic charging base for a lift-and-dock routine that never fumbles for a plug. Warm 3000K light and a clean, softly tapered silhouette for the bedside or the bistro table.",
    keyFeatures: [
      "Flared-shade silhouette with a larger 5200mAh battery",
      "Magnetic charging base for a simple lift-and-dock routine",
      "Warm 3000K light and a clean, softly tapered profile",
      "Aluminum construction in Sand Black or Sand White",
    ],
    image: asset("cordless-flute-magnetic-table-lamp", "hero.jpg"),
    category: "outdoor",
    subcategory: "cordless-table-lamps",
    subcategoryLabel: "Cordless Table Lamps",
    spaces: ["patio", "backyard", "entryway"],
    series: "Cordless Table Lamp Series",
    model: "CX-8027-MAG",
    isNew: true,
    featured: ["new-arrivals"],
    finishes: [
      { name: "Sand Black", color: "#2B2B29" },
      { name: "Sand White", color: "#EDE8DE" },
    ],
  },
  {
    id: "cordless-pleated-table-lamp",
    name: "Pleated Cordless LED Table Lamp",
    material: "Aluminum",
    price: 129,
    comparePrice: 159,
    description:
      "A finely pleated shade wraps this cordless lamp in soft, textural shadow, diffusing its warm 3000K light into an even, flattering wash. A 5200mAh battery and magnetic charging dock keep it running and cable-free from dinner service to nightcap.",
    keyFeatures: [
      "Finely pleated shade diffuses light into an even, textural wash",
      "5200mAh battery with a magnetic charging dock",
      "Warm 3000K glow, cordless and cable-free",
      "Aluminum construction in Black or White",
    ],
    image: asset("cordless-pleated-table-lamp", "hero.jpg"),
    category: "outdoor",
    subcategory: "cordless-table-lamps",
    subcategoryLabel: "Cordless Table Lamps",
    spaces: ["patio", "backyard", "outdoor-kitchen", "entryway"],
    series: "Cordless Table Lamp Series",
    model: "CX-8050",
    isNew: true,
    featured: ["new-arrivals"],
    finishes: [
      { name: "Black", color: "#1C1C1A" },
      { name: "White", color: "#EDE8DE" },
    ],
  },
  {
    id: "cordless-slotted-lantern-lamp",
    name: "Slotted Lantern Cordless LED Table Lamp",
    material: "ABS & Iron",
    price: 135,
    comparePrice: 169,
    description:
      "Vertical slots cut through the tapered shade to cast a gentle pattern of light and shadow across the table. Cordless and rechargeable with a magnetic charging base and tri-color LED, the Slotted Lantern turns from crisp daylight to warm amber at a touch.",
    keyFeatures: [
      "Vertical slotted shade casts a gentle pattern of light and shadow",
      "Tri-color LED shifts from crisp daylight to warm amber at a touch",
      "Cordless and rechargeable with a magnetic charging base",
      "Available in Black or White",
    ],
    image: asset("cordless-slotted-lantern-lamp", "hero.jpg"),
    gallery: [
      asset("cordless-slotted-lantern-lamp", "1.png"),
    ],
    category: "outdoor",
    subcategory: "cordless-table-lamps",
    subcategoryLabel: "Cordless Table Lamps",
    spaces: ["patio", "backyard", "outdoor-kitchen", "entryway"],
    series: "Cordless Table Lamp Series",
    model: "CX-8113",
    isNew: true,
    featured: ["new-arrivals"],
    finishes: [
      { name: "Black", color: "#1C1C1A" },
      { name: "White", color: "#EDE8DE" },
    ],
  },

  {
    id: "framed-bubble-glass-wall-sconce",
    name: "Framed Bubble Glass Wall Sconce",
    material: "Aluminum & Hand-Cast Bubble Glass",
    price: 139,
    comparePrice: 179,
    description:
      "An open architectural frame cradles a column of hand-cast bubble glass that sparkles like champagne the moment it's lit. The five-sided glowing surround throws a warm halo across the wall while the crystalline core catches the eye. Offered in 12″ and 16″, in matte black.",
    keyFeatures: [
      "Open architectural frame cradles a column of hand-cast bubble glass",
      "Five-sided glowing surround casts a warm halo across the wall",
      "Offered in 12-inch and 16-inch sizes",
      "Aluminum construction finished in matte black",
    ],
    image: asset("framed-bubble-glass-wall-sconce", "hero.jpg"),
    gallery: [
      asset("framed-bubble-glass-wall-sconce", "12w-side.png"),
      asset("framed-bubble-glass-wall-sconce", "20w-front.png"),
      asset("framed-bubble-glass-wall-sconce", "20w-side.png"),
      asset("framed-bubble-glass-wall-sconce", "ripple.png"),
    ],
    category: "outdoor",
    subcategory: "wall-sconces",
    subcategoryLabel: "Wall Sconces",
    spaces: ["entryway", "patio", "backyard"],
    series: "Bubble Glass Series",
    model: "JXL-BD12-BG",
    isNew: true,
    featured: ["new-arrivals", "premium"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    variants: [
      {
        name: '12" · 12W',
        model: "JXL-BD12-BG12W-5CCT",
        price: 139,
        image: asset("framed-bubble-glass-wall-sconce", "12w.png"),
      },
      {
        name: '16" · 20W',
        model: "JXL-BD12-BG20W-5CCT",
        price: 159,
        image: asset("framed-bubble-glass-wall-sconce", "20w.png"),
      },
    ],
    story: {
      title: "Light Caught in a Frame",
      body: "An architectural surround holds a column of bubble glass suspended in open air. By day it reads as a piece of minimalist sculpture; after dark, the glass ignites into a field of tiny sparkling points.",
      image: asset("framed-bubble-glass-wall-sconce", "hero.jpg"),
    },
  },

  // ─── Indoor Lighting · Pendants & Chandeliers ────────────────
  {
    id: "modern-crossbeam-pendant-light-matte-black",
    name: "Modern Crossbeam LED Pendant Light",
    subtitle: "Matte Black Asymmetric LED Pendant",
    material: "Aluminum & Steel",
    price: 249,
    description:
      "A sculptural composition of three intersecting matte black bars, each carrying its own integrated LED light source, suspended from a slim multi-point ceiling canopy. The asymmetric arrangement reads as modern art by day and resolves into a warm architectural glow after dark, a striking focal point over a dining table, kitchen island, or entry console.",
    image: asset("modern-crossbeam-pendant-light-matte-black", "hero.png"),
    gallery: [
      asset("modern-crossbeam-pendant-light-matte-black", "alt-1.png"),
      asset("modern-crossbeam-pendant-light-matte-black", "alt-2.png"),
      asset("modern-crossbeam-pendant-light-matte-black", "alt-3.png"),
      asset("modern-crossbeam-pendant-light-matte-black", "alt-4.png"),
      asset("modern-crossbeam-pendant-light-matte-black", "alt-5.png"),
    ],
    category: "indoor",
    subcategory: "pendant-lights",
    subcategoryLabel: "Pendant Lights",
    spaces: ["dining-room", "kitchen-island", "entryway"],
    isNew: true,
    featured: ["new-arrivals"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    keyFeatures: [
      "Three intersecting bars in a sculptural, asymmetric arrangement",
      "Integrated LED light source along each arm",
      "Slim ceiling canopy with multi-point cable suspension",
      "A modern focal point suited to dining tables, islands, and entryways",
    ],
    story: {
      title: "Composition in Light",
      body: "Three bars, crossed at deliberate angles, hold together as one balanced form. It's less a fixture than a piece of suspended sculpture, one that happens to light the room beneath it.",
      image: asset("modern-crossbeam-pendant-light-matte-black", "hero.png"),
    },
  },

  {
    id: "modern-double-square-pendant-light-brushed-gold",
    name: "Modern Double Square LED Pendant Light",
    subtitle: "Brushed Gold Two-Tier LED Pendant",
    material: "Aluminum",
    price: 329,
    description:
      "Two square LED rings, nested and suspended at different heights from a single linear canopy, cast a soft, layered glow over a dining table or living space. Finished in brushed gold for a warmer, more refined presence than the matte black original.",
    image: asset("modern-double-square-pendant-light-brushed-gold", "hero.png"),
    category: "indoor",
    subcategory: "pendant-lights",
    subcategoryLabel: "Pendant Lights",
    spaces: ["dining-room", "kitchen-island"],
    isNew: true,
    featured: ["new-arrivals"],
    finishes: [{ name: "Brushed Gold", color: "#B8935A" }],
    keyFeatures: [
      "Two nested square LED rings suspended at different drop heights",
      "Integrated LED light source along each ring",
      "Single linear ceiling canopy with multi-point cable suspension",
      "Brushed gold finish for a warmer, refined presence",
    ],
    story: {
      title: "Layered Geometry",
      body: "Two squares, offset in height and scale, read as one continuous gesture from below. The brushed gold finish softens the geometry into something warmer, suited to a room that wants a little more shimmer.",
      image: asset("modern-double-square-pendant-light-brushed-gold", "hero.png"),
    },
  },

  {
    id: "modern-double-square-pendant-chandelier-matte-black",
    name: "Modern Double Square LED Pendant Chandelier",
    subtitle: "Matte Black Two-Tier LED Chandelier",
    material: "Aluminum",
    price: 349,
    description:
      "Two square LED rings, nested and suspended at different heights from a single linear canopy, build into a layered chandelier silhouette over a dining table or great room. Finished in matte black for a bold, architectural statement.",
    image: asset("modern-double-square-pendant-chandelier-matte-black", "hero.png"),
    category: "indoor",
    subcategory: "chandeliers",
    subcategoryLabel: "Chandeliers",
    spaces: ["dining-room", "kitchen-island"],
    isNew: true,
    featured: ["new-arrivals"],
    finishes: [{ name: "Matte Black", color: "#1C1C1A" }],
    keyFeatures: [
      "Two nested square LED rings suspended at different drop heights",
      "Integrated LED light source along each ring",
      "Single linear ceiling canopy with multi-point cable suspension",
      "Matte black finish for a bold architectural statement",
    ],
    story: {
      title: "Layered Geometry",
      body: "Two squares, offset in height and scale, build into a single chandelier silhouette substantial enough to anchor a great room. Matte black keeps it graphic, architectural, unmistakably modern.",
      image: asset("modern-double-square-pendant-chandelier-matte-black", "hero.png"),
    },
  },
];

/* Extra higher-quality product photos, merged onto each product's gallery so
 * the variant configurator shows them as additional views. */
const EXTRA_IMAGES: Record<string, string[]> = {
  "8-inch-wall-light": [asset("8-inch-wall-light", "alt-1.png"), asset("8-inch-wall-light", "alt-2.png"), asset("8-inch-wall-light", "alt-3.png"), asset("8-inch-wall-light", "alt-4.png"), asset("8-inch-wall-light", "alt-5.png")],
  "modern-wall-fixture-rgbcw": [asset("modern-wall-fixture-rgbcw", "alt-1.png"), asset("modern-wall-fixture-rgbcw", "alt-2.png"), asset("modern-wall-fixture-rgbcw", "alt-3.png"), asset("modern-wall-fixture-rgbcw", "alt-4.png"), asset("modern-wall-fixture-rgbcw", "alt-5.png"), asset("modern-wall-fixture-rgbcw", "alt-6.png")],
  "tunable-led-cylinder-wall-sconce": [asset("tunable-led-cylinder-wall-sconce", "alt-1.png"), asset("tunable-led-cylinder-wall-sconce", "alt-2.png"), asset("tunable-led-cylinder-wall-sconce", "alt-3.png")],
  "modern-linear-wall-light-rgbcw": [asset("modern-linear-wall-light-rgbcw", "alt-1.jpg"), asset("modern-linear-wall-light-rgbcw", "alt-2.png"), asset("modern-linear-wall-light-rgbcw", "alt-3.png"), asset("modern-linear-wall-light-rgbcw", "alt-4.png"), asset("modern-linear-wall-light-rgbcw", "alt-5.jpg")],
  "bubble-glass-wall-sconce": [asset("bubble-glass-wall-sconce", "alt-1.png"), asset("bubble-glass-wall-sconce", "alt-2.png"), asset("bubble-glass-wall-sconce", "alt-3.png")],
  "linear-wall-fixture": [asset("linear-wall-fixture", "alt-1.png"), asset("linear-wall-fixture", "alt-2.png"), asset("linear-wall-fixture", "alt-3.png"), asset("linear-wall-fixture", "alt-4.png"), asset("linear-wall-fixture", "alt-5.png"), asset("linear-wall-fixture", "alt-6.png")],
  "landscape-path-light": [asset("landscape-path-light", "alt-1.png")],
  "landscape-spot-light-12w": [asset("landscape-spot-light-12w", "alt-1.jpg"), asset("landscape-spot-light-12w", "alt-2.jpg"), asset("landscape-spot-light-12w", "alt-3.png"), asset("landscape-spot-light-12w", "alt-4.png"), asset("landscape-spot-light-12w", "alt-5.png")],
  "rotatable-step-light": [asset("rotatable-step-light", "alt-1.png"), asset("rotatable-step-light", "alt-2.png"), asset("rotatable-step-light", "alt-3.png"), asset("rotatable-step-light", "alt-4.png")],
  "landscape-lighting-kit": [asset("landscape-lighting-kit", "alt-1.png"), asset("landscape-lighting-kit", "alt-2.jpg"), asset("landscape-lighting-kit", "alt-3.png"), asset("landscape-lighting-kit", "alt-4.jpg"), asset("landscape-lighting-kit", "alt-5.png"), asset("landscape-lighting-kit", "alt-6.png")],
  "triangle-up-down-wall-lamp": [asset("triangle-up-down-wall-lamp", "alt-1.png"), asset("triangle-up-down-wall-lamp", "alt-2.png"), asset("triangle-up-down-wall-lamp", "alt-3.png")],
};

for (const p of products) {
  const extra = EXTRA_IMAGES[p.id];
  if (extra) p.gallery = [...(p.gallery ?? []), ...extra];
}

/* ── Selectors ── */

export const bestSellers = products.filter((p) => p.bestSeller);
export const newArrivals = products.filter((p) => p.isNew);

/** True when a product ships a color-changing (RGB/RGBCW/RGBW) variant. */
export function hasRgbVariant(p: Product): boolean {
  return !!p.variants?.some((v) => v.rgb);
}

/** The video shown for a product in the RGB collection, the RGB variant's own
 * clip if it has one, otherwise the product's video or any variant video. */
export function rgbVideo(p: Product): string | undefined {
  return (
    p.variants?.find((v) => v.rgb && v.video)?.video ??
    p.video ??
    p.variants?.find((v) => v.video)?.video
  );
}

/** The still image shown for an RGB product when no video exists (e.g. step light). */
export function rgbImage(p: Product): string {
  return p.variants?.find((v) => v.rgb && v.image)?.image ?? p.image;
}

/** Products that offer an RGB color engine, surfaced in the RGB collection. */
export const rgbProducts = products.filter(hasRgbVariant);

/**
 * True only when a real "Certification" spec (e.g. ETL, cETL, UL) is present.
 * Certifications must never be shown as a blanket site-wide badge, the trust
 * badge on the product page checks this before rendering the ETL mark, so it
 * only ever appears on the exact SKU/variant it was verified for.
 */
export function hasCertificationSpec(specs?: Spec[]): boolean {
  return !!specs?.some((s) => s.label === "Certification");
}

export function productsByCategory(category: Category): Product[] {
  if (category === "smart") return products.filter((p) => p.smart);
  return products.filter((p) => p.category === category);
}

export function productsBySpace(space: SpaceSlug): Product[] {
  return products.filter((p) => p.spaces.includes(space));
}

export function productsByFeatured(tag: FeaturedTag): Product[] {
  return products.filter((p) => p.featured?.includes(tag));
}
