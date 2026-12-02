import type { VipTier } from "@prisma/client";

/**
 * Pure loyalty / membership constants & tier math, safe to import from client
 * components. (The DB-backed logic lives in `@/lib/loyalty`, which is server-only.)
 *
 * THH Living Membership, a luxury private-client program (not a coupon scheme):
 *   Member → Preferred → Elite → Black Elite, by lifetime spend, with a rising
 *   points-earn multiplier and escalating privileges at each level.
 */

export const POINTS_PER_DOLLAR = 1; // base rate (Member); scaled by tier below

/** Membership progression order, lowest → highest. */
export const TIER_ORDER: VipTier[] = ["MEMBER", "PREFERRED", "ELITE", "BLACK_ELITE"];

/** Lifetime-spend thresholds (USD) to *reach* each tier. */
export const TIER_THRESHOLDS: Record<VipTier, number> = {
  MEMBER: 0,
  PREFERRED: 500,
  ELITE: 2500,
  BLACK_ELITE: 10000,
};

/** Points earned per $1 spent, by current standing. */
export const TIER_EARN_RATE: Record<VipTier, number> = {
  MEMBER: 1,
  PREFERRED: 1.25,
  ELITE: 1.5,
  BLACK_ELITE: 2,
};

/** Points → store credit. Points never expire and keep accruing at every tier. */
export const REDEMPTION_OPTIONS = [
  { points: 500, credit: 25 },
  { points: 1000, credit: 60 },
  { points: 2000, credit: 150 },
] as const;

export type TierMeta = {
  label: string;
  /** Badge metal name shown to members. */
  badge: string;
  requirement: string;
  earnRate: number;
  threshold: number;
  description: string;
  perks: string[];
};

export const TIER_META: Record<VipTier, TierMeta> = {
  MEMBER: {
    label: "Member",
    badge: "Silver",
    requirement: "Complimentary with account registration",
    earnRate: 1,
    threshold: 0,
    description: "Your introduction to the THH Living private client experience.",
    perks: [
      "Earn 1 point for every $1 spent",
      "Access to our standard rewards",
      "Access to public collections",
      "Order history & white-glove tracking",
    ],
  },
  PREFERRED: {
    label: "Preferred",
    badge: "Gold",
    requirement: "$500 lifetime spend",
    earnRate: 1.25,
    threshold: 500,
    description: "Recognition for our valued clients, with earlier access and private offers.",
    perks: [
      "Earn 1.25 points for every $1 spent",
      "Early access to selected product launches",
      "Exclusive member-only offers",
      "Priority client support",
    ],
  },
  ELITE: {
    label: "Elite",
    badge: "Premium Gold",
    requirement: "$2,500 lifetime spend",
    earnRate: 1.5,
    threshold: 2500,
    description: "Priority standing with access to limited collections and private events.",
    perks: [
      "Earn 1.5 points for every $1 spent",
      "Priority access to limited collections",
      "VIP product releases",
      "Invitations to exclusive Elite events & promotions",
    ],
  },
  BLACK_ELITE: {
    label: "Black Elite",
    badge: "Black & Gold",
    requirement: "$10,000 lifetime spend",
    earnRate: 2,
    threshold: 10000,
    description: "Our highest distinction, an invitation-only, concierge-level relationship.",
    perks: [
      "Earn 2 points for every $1 spent",
      "Access to Black Elite-only products",
      "First access to every new collection",
      "Invitation-only promotions",
      "Concierge-level client experience",
    ],
  },
};

/** The tier a customer holds for a given lifetime spend. */
export function calculateTier(totalSpent: number): VipTier {
  if (totalSpent >= TIER_THRESHOLDS.BLACK_ELITE) return "BLACK_ELITE";
  if (totalSpent >= TIER_THRESHOLDS.ELITE) return "ELITE";
  if (totalSpent >= TIER_THRESHOLDS.PREFERRED) return "PREFERRED";
  return "MEMBER";
}

/** The next tier up, or null at the top. */
export function nextTier(tier: VipTier): VipTier | null {
  const i = TIER_ORDER.indexOf(tier);
  return i >= 0 && i < TIER_ORDER.length - 1 ? TIER_ORDER[i + 1] : null;
}

/** Spend threshold for the next tier, or null if already at the top. */
export function nextTierThreshold(tier: VipTier): number | null {
  const next = nextTier(tier);
  return next ? TIER_THRESHOLDS[next] : null;
}

/** Earn multiplier for the member's current standing. */
export function earnRateForTier(tier: VipTier): number {
  return TIER_EARN_RATE[tier] ?? 1;
}

export type TierProgress = {
  isMax: boolean;
  nextLabel: string | null;
  nextThreshold: number | null;
  remaining: number;
  pct: number;
};

/** Everything the UI needs to render a progress bar + message toward next tier. */
export function tierProgress(tier: VipTier, totalSpent: number): TierProgress {
  const threshold = nextTierThreshold(tier);
  if (threshold === null) {
    return { isMax: true, nextLabel: null, nextThreshold: null, remaining: 0, pct: 100 };
  }
  const next = nextTier(tier)!;
  const floor = TIER_THRESHOLDS[tier];
  const span = threshold - floor || threshold;
  const pct = Math.min(100, Math.max(0, ((totalSpent - floor) / span) * 100));
  return {
    isMax: false,
    nextLabel: TIER_META[next].label,
    nextThreshold: threshold,
    remaining: Math.max(0, threshold - totalSpent),
    pct,
  };
}

/** True when a member of `userTier` can access content gated to `minTier`. */
export function tierAllows(userTier: VipTier, minTier: VipTier): boolean {
  return TIER_ORDER.indexOf(userTier) >= TIER_ORDER.indexOf(minTier);
}
