import type { DesignNeed, Priority, ProductLite } from "@/lib/design/recommender";

export type TierLine = {
  productId: string;
  slug: string;
  name: string;
  image: string;
  finish: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type TierKey = "good" | "better" | "best";

export type BudgetTier = {
  key: TierKey;
  label: string;
  description: string;
  lines: TierLine[];
  itemCount: number;
  total: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

const TIER_META: Record<TierKey, { label: string; description: string; priorities: Priority[] }> = {
  good: {
    label: "Good",
    description: "The essentials done beautifully, a complete, budget-conscious start.",
    priorities: ["essential"],
  },
  better: {
    label: "Better",
    description: "Our recommended design, full coverage across every key zone.",
    priorities: ["essential", "recommended"],
  },
  best: {
    label: "Best",
    description: "The signature install, premium fixtures and full scene control.",
    priorities: ["essential", "recommended", "premium"],
  },
};

function pickProduct(need: DesignNeed, tier: TierKey): ProductLite {
  const c = need.candidates;
  if (tier === "good") return c[0];
  if (tier === "best") return c[c.length - 1];
  return c[Math.floor((c.length - 1) / 2)]; // mid for "better"
}

function tierQuantity(need: DesignNeed, tier: TierKey): number {
  if (need.key === "garden") return 1; // system kit is a single unit
  if (tier === "good") return Math.max(1, Math.round(need.quantity * 0.8));
  if (tier === "best") return Math.max(1, Math.round(need.quantity * 1.25));
  return need.quantity;
}

function buildTier(needs: DesignNeed[], key: TierKey): BudgetTier {
  const meta = TIER_META[key];
  const lines: TierLine[] = needs
    .filter((n) => meta.priorities.includes(n.priority))
    .map((need) => {
      const product = pickProduct(need, key);
      const quantity = tierQuantity(need, key);
      const unitPrice = product.price;
      return {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        finish: null,
        unitPrice,
        quantity,
        lineTotal: round2(unitPrice * quantity),
      };
    });

  const total = round2(lines.reduce((sum, l) => sum + l.lineTotal, 0));
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  return { key, label: meta.label, description: meta.description, lines, itemCount, total };
}

/** Build all three budget tiers from the resolved needs. */
export function buildBudgetTiers(needs: DesignNeed[]): BudgetTier[] {
  const tiers: BudgetTier[] = [
    buildTier(needs, "good"),
    buildTier(needs, "better"),
    buildTier(needs, "best"),
  ];
  // "Good" can be empty if there were no essential needs, fall back to Better.
  if (tiers[0].lines.length === 0) tiers[0] = { ...tiers[1], key: "good", label: "Good" };
  return tiers;
}
