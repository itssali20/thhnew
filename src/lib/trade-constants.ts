/**
 * Client-safe constants for THH Trade & the Designer Community (Steps 13 to 14).
 * Server-only helpers live in trade.ts.
 */

export const TRADE_TYPES = [
  {
    value: "DESIGNER",
    label: "Designer",
    blurb: "Interior, lighting & outdoor living designers.",
    directory: true,
  },
  {
    value: "ARCHITECT",
    label: "Architect",
    blurb: "Residential & commercial architecture practices.",
    directory: true,
  },
  {
    value: "BUILDER",
    label: "Builder",
    blurb: "Custom home builders & developers.",
    directory: false,
  },
  {
    value: "LANDSCAPE_CONTRACTOR",
    label: "Landscape Contractor",
    blurb: "Landscape design & outdoor construction firms.",
    directory: true,
  },
  {
    value: "INSTALLER",
    label: "Installer",
    blurb: "Certified lighting & smart-home installers.",
    directory: false,
  },
] as const;

export type TradeTypeValue = (typeof TRADE_TYPES)[number]["value"];

export const TRADE_TYPE_LABEL: Record<string, string> = Object.fromEntries(
  TRADE_TYPES.map((t) => [t.value, t.label])
);

export const TRADE_BENEFITS = [
  {
    title: "Trade Pricing",
    body: "An automatic member discount applied to every order at checkout.",
  },
  {
    title: "Project Pricing",
    body: "Tailored quotes and volume pricing for large installations.",
  },
  {
    title: "Exclusive Products",
    body: "Early access to new collections and trade-only fixtures.",
  },
  {
    title: "Priority Support",
    body: "A dedicated line for specifications, lead times and logistics.",
  },
] as const;

export const TRADE_STATUS_LABEL: Record<string, string> = {
  PENDING: "Under Review",
  APPROVED: "Approved",
  REJECTED: "Not Approved",
};

/** Fixed membership tiers an admin assigns on approval, each maps to a flat checkout discount. */
export const TRADE_TIERS = [
  { value: "TRADE", label: "Trade Member", discountPercent: 15 },
  { value: "PROFESSIONAL", label: "Professional Member", discountPercent: 20 },
  { value: "ELITE", label: "Elite Member", discountPercent: 25 },
] as const;

export type TradeTierValue = (typeof TRADE_TIERS)[number]["value"];

export const TIER_LABEL: Record<string, string> = Object.fromEntries(
  TRADE_TIERS.map((t) => [t.value, t.label])
);

export const TIER_DISCOUNT: Record<string, number> = Object.fromEntries(
  TRADE_TIERS.map((t) => [t.value, t.discountPercent])
);

/** Designer-facing types that appear in the public directory. */
export const DIRECTORY_TYPES = TRADE_TYPES.filter((t) => t.directory).map(
  (t) => t.value
);
