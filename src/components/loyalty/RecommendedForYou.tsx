import Image from "next/image";
import Link from "next/link";
import type { VipTier } from "@prisma/client";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { products, type Product, type Category } from "@/data/products";
import { getVisibleProducts } from "@/lib/db-product";
import { TIER_META, nextTier, tierAllows } from "@/lib/loyalty-constants";

/**
 * True when this member's tier can see `p`. getVisibleProducts already
 * excludes Early Access products they don't qualify for (see db-product.ts),
 * so this candidate list is already correctly filtered; this exists only to
 * surface an unlocked Early Access piece as a scored privilege below, not to
 * gate anything a second time.
 */
function isUnlockedExclusive(p: Product, tier: VipTier): boolean {
  return !!p.earlyAccess && !!p.minTier && p.minTier !== "MEMBER" && tierAllows(tier, p.minTier);
}

/**
 * "Recommended For You", personalized by the member's purchase history,
 * favorite categories and membership tier. Falls back to best-sellers for new
 * members. Tier-exclusive pieces the member already qualifies for are surfaced
 * as a privilege of their standing.
 */

const byId = new Map(products.map((p) => [p.id, p]));

function tierMessage(tier: VipTier): string {
  const next = nextTier(tier);
  if (tier === "MEMBER" && next) {
    return `Unlock 1.25× points and early access, you're on your way to ${TIER_META[next].label}.`;
  }
  if (next) {
    return `As a ${TIER_META[tier].label} member, you qualify for early access to upcoming collections${
      next ? `, and ${TIER_META[next].label} privileges await.` : "."
    }`;
  }
  return "As a Black Elite member, you receive first and priority access to every new release.";
}

export default async function RecommendedForYou({
  userId,
  tier,
}: {
  userId: string;
  tier: VipTier;
}) {
  // Build the member's category affinity from past purchases.
  const [items, visibleProducts] = await Promise.all([
    db.orderItem.findMany({
      where: { order: { userId, status: { not: "PENDING" } } },
      select: { productId: true },
      take: 200,
    }),
    // Passing this member's own tier means an Early Access product they
    // don't qualify for is excluded up front, same rule as every other
    // listing on the storefront, this component doesn't get its own carve-out.
    getVisibleProducts(tier),
  ]);

  const purchased = new Set<string>();
  const categoryScore = new Map<Category, number>();
  for (const it of items) {
    if (!it.productId) continue;
    purchased.add(it.productId);
    const prod = byId.get(it.productId);
    if (prod) categoryScore.set(prod.category, (categoryScore.get(prod.category) ?? 0) + 1);
  }

  const favorites = [...categoryScore.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat);

  // Rank candidates: not already owned, favorite categories first, then
  // best-sellers / an unlocked Early Access piece they now qualify for.
  // visibleProducts is already tier-filtered by getVisibleProducts(tier)
  // above, an Early Access product this member doesn't qualify for never
  // reaches this list at all, so there's nothing left to gate here. Reads
  // visibleProducts (not the raw static byId map above), a deleted product
  // must never be recommended even if it's still in someone's past purchase
  // history for category-affinity scoring.
  const candidates = visibleProducts
    .filter((p) => !purchased.has(p.id))
    .map((p) => {
      let score = 0;
      const favIdx = favorites.indexOf(p.category);
      if (favIdx === 0) score += 6;
      else if (favIdx === 1) score += 4;
      else if (favIdx > 1) score += 2;
      if (p.bestSeller) score += 2;
      if (isUnlockedExclusive(p, tier)) score += 3; // surface unlocked exclusives
      if (p.isNew) score += 1;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((c) => c.p);

  if (candidates.length === 0) return null;

  const hasHistory = favorites.length > 0;

  return (
    <div>
      <div className="flex items-end justify-between mb-2">
        <h2 className="text-[12px] tracking-[0.35em] uppercase font-semibold text-ink-muted">
          Recommended For You
        </h2>
        <Link
          href="/collections"
          className="text-[11px] tracking-[0.2em] uppercase font-medium text-gold-ink hover:text-ink transition-colors"
        >
          Shop all →
        </Link>
      </div>
      <p className="text-[14px] text-ink-muted leading-relaxed mb-7 max-w-2xl">
        {hasHistory
          ? "Based on your recent purchases and your membership standing, we selected these for you. "
          : ""}
        {tierMessage(tier)}
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {candidates.map((p: Product) => {
          const exclusive = isUnlockedExclusive(p, tier);
          return (
            <Link
              key={p.id}
              href={`/products/${p.id}`}
              className="group block bg-white border border-line-light rounded-2xl overflow-hidden hover:border-gold-ink/40 hover:shadow-[0_4px_24px_rgba(40,30,15,0.08)] transition-all"
            >
              <div className="relative aspect-square overflow-hidden bg-ivory-soft">
                <Image
                  src={p.image}
                  alt={p.name}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                  sizes="(max-width:1024px) 50vw, 25vw"
                />
                {exclusive && (
                  <span className="absolute top-3 left-3 text-[9px] tracking-[0.18em] uppercase font-semibold text-white bg-ink/80 backdrop-blur-sm px-2.5 py-1 rounded-full">
                    {TIER_META[p.minTier as VipTier].label}
                  </span>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-serif text-[17px] font-light text-ink leading-snug group-hover:text-gold-ink transition-colors line-clamp-2">
                  {p.name}
                </h3>
                <p className="text-[14px] text-gold-ink font-medium mt-2">{formatPrice(p.price)}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
