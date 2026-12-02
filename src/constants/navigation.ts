import type { Category, SpaceSlug } from "@/data/products";

export interface NavLink {
  label: string;
  href: string;
}

export interface CollectionGroup {
  title: string;
  category: Category;
  href: string;
  blurb: string;
  items: NavLink[];
}

/* ── Main collections (drives the mega-menu, footer & collection filters) ── */

export const MAIN_COLLECTIONS: CollectionGroup[] = [
  {
    title: "Outdoor Lighting",
    category: "outdoor",
    href: "/collections?category=outdoor",
    blurb: "Architectural fixtures that define façades, thresholds and exteriors.",
    items: [
      { label: "Wall Lights", href: "/collections?category=outdoor&sub=wall-lights" },
      { label: "Wall Sconces", href: "/collections?category=outdoor&sub=wall-sconces" },
      { label: "Cordless Table Lamps", href: "/collections?category=outdoor&sub=cordless-table-lamps" },
      { label: "Flood Lights", href: "/collections?category=outdoor&sub=flood-lights" },
      { label: "Security Lights", href: "/collections?category=outdoor&sub=security-lights" },
      { label: "Deck & Step Lights", href: "/collections?category=outdoor&sub=deck-step-lights" },
      { label: "String Lights", href: "/collections?category=outdoor&sub=string-lights" },
      { label: "Outdoor Pendants", href: "/collections?category=outdoor&sub=outdoor-pendants" },
      { label: "Outdoor Ceiling Lights", href: "/collections?category=outdoor&sub=outdoor-ceiling-lights" },
    ],
  },
  {
    title: "Indoor Lighting",
    category: "indoor",
    href: "/collections?category=indoor",
    blurb: "Refined fixtures for interior rooms, from entry pendants to dining chandeliers.",
    items: [
      { label: "Pendant Lights", href: "/collections?category=indoor&sub=pendant-lights" },
      { label: "Linear Pendant Lights", href: "/collections?category=indoor&sub=linear-pendant-lights" },
      { label: "Chandeliers", href: "/collections?category=indoor&sub=chandeliers" },
      { label: "Ceiling Lights", href: "/collections?category=indoor&sub=ceiling-lights" },
      { label: "Flush Mount Ceiling Lights", href: "/collections?category=indoor&sub=flush-mount-ceiling-lights" },
    ],
  },
  {
    title: "Landscape Lighting",
    category: "landscape",
    href: "/collections?category=landscape",
    blurb: "Low-voltage systems that sculpt gardens, paths and hardscape.",
    items: [
      { label: "Path Lights", href: "/collections?category=landscape&sub=path-lights" },
      { label: "Spot Lights", href: "/collections?category=landscape&sub=spot-lights" },
      { label: "Garden Lights", href: "/collections?category=landscape&sub=garden-lights" },
      { label: "Bollard Lights", href: "/collections?category=landscape&sub=bollard-lights" },
      { label: "Tree Lighting", href: "/collections?category=landscape&sub=tree-lighting" },
      { label: "Well Lights", href: "/collections?category=landscape&sub=well-lights" },
      { label: "Hardscape Lights", href: "/collections?category=landscape&sub=hardscape-lights" },
      { label: "Landscape Lighting Kits", href: "/collections?category=landscape&sub=garden-lights" },
    ],
  },
  {
    title: "Ceiling Fans",
    category: "fans",
    href: "/collections?category=fans",
    blurb: "Precision-balanced motors engineered for covered exteriors.",
    items: [
      { label: "Modern Ceiling Fans", href: "/collections?category=fans&sub=modern-fans" },
      { label: "Outdoor Ceiling Fans", href: "/collections?category=fans&sub=outdoor-fans" },
      { label: "Smart Ceiling Fans", href: "/collections?category=fans&sub=smart-fans" },
      { label: "Large Space Fans", href: "/collections?category=fans&sub=large-space-fans" },
      { label: "DC Motor Fans", href: "/collections?category=fans&sub=dc-motor-fans" },
    ],
  },
  {
    title: "Smart Lighting",
    category: "smart",
    href: "/collections?category=smart",
    blurb: "App- and voice-controlled outdoor light & climate systems.",
    items: [
      { label: "Smart Landscape Lighting", href: "/collections?category=smart" },
      { label: "RGBCW Lighting", href: "/collections/rgb" },
      { label: "Smart Controllers", href: "/collections?category=smart" },
      { label: "Smart Transformers", href: "/collections?category=smart" },
      { label: "Smart Fan Controls", href: "/collections?category=smart" },
    ],
  },
  {
    title: "Power & Control",
    category: "power",
    href: "/collections?category=power",
    blurb: "Transformers, cable and connectors, the backbone of every install.",
    items: [
      { label: "Transformers", href: "/collections?category=power&sub=transformers" },
      { label: "Smart Transformers", href: "/collections?category=power&sub=smart-transformers" },
      { label: "Low Voltage Cable", href: "/collections?category=power&sub=low-voltage-cable" },
      { label: "Waterproof Connectors", href: "/collections?category=power&sub=waterproof-connectors" },
      { label: "Extension Cables", href: "/collections?category=power&sub=extension-cables" },
      { label: "Accessories", href: "/collections?category=power&sub=accessories" },
    ],
  },
];

/* ── Shop by space ── */

export const SHOP_BY_SPACE: { label: string; slug: SpaceSlug; href: string }[] = [
  { label: "Patio", slug: "patio", href: "/collections?space=patio" },
  { label: "Garden", slug: "garden", href: "/collections?space=garden" },
  { label: "Pool Area", slug: "pool-area", href: "/collections?space=pool-area" },
  { label: "Driveway", slug: "driveway", href: "/collections?space=driveway" },
  { label: "Walkway", slug: "walkway", href: "/collections?space=walkway" },
  { label: "Entryway", slug: "entryway", href: "/collections?space=entryway" },
  { label: "Outdoor Kitchen", slug: "outdoor-kitchen", href: "/collections?space=outdoor-kitchen" },
  { label: "Backyard", slug: "backyard", href: "/collections?space=backyard" },
  { label: "Kitchen Island", slug: "kitchen-island", href: "/collections?space=kitchen-island" },
  { label: "Dining Room", slug: "dining-room", href: "/collections?space=dining-room" },
];

/* ── Featured collections ── */

export const FEATURED_COLLECTIONS: NavLink[] = [
  { label: "New Arrivals", href: "/collections?featured=new-arrivals" },
  { label: "Best Sellers", href: "/collections?featured=best-sellers" },
  { label: "RGB Collection", href: "/collections/rgb" },
  { label: "Premium Collection", href: "/collections?featured=premium" },
  { label: "Professional Series", href: "/collections?featured=professional" },
];

/* ── Social profiles ──
 * Only list a platform here once its OFFICIAL THH Living profile is live.
 * Anything not listed is intentionally hidden from the site until it's active,
 * so we never link to a placeholder or dead social page.
 */
export const SOCIAL_LINKS: NavLink[] = [
  { label: "Instagram", href: "https://www.instagram.com/thhliving" },
  // Pinterest, no official profile yet; hidden until it's live.
  // LinkedIn, no official profile yet; hidden until it's live.
];

/* ── Customer support ── */

export const CUSTOMER_SUPPORT: NavLink[] = [
  { label: "Membership Program", href: "/membership" },
  { label: "Design My Space", href: "/design" },
  { label: "Designer Community", href: "/designers" },
  { label: "Trade Program", href: "/trade" },
  { label: "Our Story", href: "/about" },
  { label: "Warranty", href: "/warranty" },
  { label: "Shipping Policy", href: "/shipping" },
  { label: "Returns & Refunds", href: "/returns" },
  { label: "Contact Us", href: "/contact" },
  { label: "Track Your Order", href: "/track-order" },
];
