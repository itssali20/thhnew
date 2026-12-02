import "server-only";
import { db } from "@/lib/db";

export type GiftWithPurchase = {
  /** The product in the cart that unlocks this gift, for display ("free with your X"). */
  triggerProductName: string;
  giftProductId: string;
  name: string;
  slug: string;
  image: string;
  /** The gift's normal price, shown struck through as the "value" of the free gift. */
  value: number;
};

/**
 * Every free gift unlocked by the products currently in a cart. One gift per
 * unique gift product, deduped, no matter how many qualifying items (or how
 * many different qualifying products pointing at the same gift) are in the
 * cart, a customer buying 3 of a qualifying product still gets the gift once.
 */
export async function getActiveGifts(productIds: string[]): Promise<GiftWithPurchase[]> {
  const uniqueIds = [...new Set(productIds)];
  if (uniqueIds.length === 0) return [];

  const triggers = await db.product.findMany({
    where: { id: { in: uniqueIds }, giftWithPurchaseEnabled: true, giftProductId: { not: null } },
    select: {
      name: true,
      giftProduct: { select: { id: true, name: true, slug: true, image: true, price: true } },
    },
  });

  const byGiftId = new Map<string, GiftWithPurchase>();
  for (const t of triggers) {
    if (!t.giftProduct || byGiftId.has(t.giftProduct.id)) continue;
    byGiftId.set(t.giftProduct.id, {
      triggerProductName: t.name,
      giftProductId: t.giftProduct.id,
      name: t.giftProduct.name,
      slug: t.giftProduct.slug,
      image: t.giftProduct.image,
      value: Number(t.giftProduct.price),
    });
  }
  return [...byGiftId.values()];
}
