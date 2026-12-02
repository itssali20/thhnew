import { db } from "@/lib/db";
import { computeTotals } from "@/lib/pricing";
import { guestItemId, type GuestCartEntry } from "@/lib/guest-cart";
import { variantLabel, variantOrderLabel, type ProductVariant } from "@/data/products";

/**
 * Price for the option the customer actually selected.
 *
 * The cart line's `finish` is the configuration string built on the product
 * page ("Matte Black · 100 ft — 12/2 — 300W Max"), so the chosen option is
 * matched back by its own label. An option with an absolute price replaces
 * the base price; a priceDelta is an upcharge on top of it. Without this the
 * cart would silently charge the base price for every option, no matter which
 * one was picked.
 */
export function resolveUnitPrice(
  basePrice: number,
  sizes: unknown,
  finish: string | null
): number {
  if (!finish || !Array.isArray(sizes) || sizes.length === 0) return basePrice;
  const parts = finish.split("·").map((p) => p.trim());
  const match = (sizes as ProductVariant[]).find((v) => {
    if (!v || typeof v.name !== "string") return false;
    // Match the descriptive form written onto the line, the short button label,
    // and the bare name, so lines saved by any past format still price right.
    const candidates = [variantOrderLabel(v), variantLabel(v), v.name];
    return parts.some((p) => candidates.some((c) => c && p === c));
  });
  if (!match) return basePrice;
  if (typeof match.price === "number") return match.price;
  if (typeof match.priceDelta === "number") return basePrice + match.priceDelta;
  return basePrice;
}

/** A cart row flattened + money converted from Decimal → number for the UI. */
export type CartLine = {
  id: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  material: string;
  finish: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  freeShippingEligible: boolean;
};

export async function getCartLines(userId: string): Promise<CartLine[]> {
  const items = await db.cartItem.findMany({
    where: { userId },
    include: { product: true },
    orderBy: { createdAt: "asc" },
  });

  return items
    // A soft-deleted product must silently drop out of the cart rather than
    // stay orderable forever.
    .filter((i) => !i.product.deletedAt)
    .map((i) => {
      // Decimal → number at the boundary, then adjusted for the selected option.
      const unitPrice = resolveUnitPrice(Number(i.product.price), i.product.sizes, i.finish);
      return {
        id: i.id,
        productId: i.productId,
        slug: i.product.slug,
        name: i.product.name,
        image: i.product.image,
        material: i.product.material,
        finish: i.finish || null,
        unitPrice,
        quantity: i.quantity,
        lineTotal: unitPrice * i.quantity,
        freeShippingEligible: i.product.freeShippingEligible,
      };
    });
}

/** Sum of line totals for products NOT marked free-shipping eligible. */
export function nonEligibleShippingSubtotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + (l.freeShippingEligible ? 0 : l.lineTotal), 0);
}

/** Money math lives in ONE place so cart, checkout & order all agree. */
export function cartTotals(lines: CartLine[], discountPercent = 0, storeCredit = 0) {
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  return {
    ...computeTotals(subtotal, discountPercent, storeCredit, nonEligibleShippingSubtotal(lines)),
    count,
  };
}

/** Resolve guest cookie entries into CartLine[] (prices always from DB). */
export async function getGuestCartLines(entries: GuestCartEntry[]): Promise<CartLine[]> {
  if (entries.length === 0) return [];
  const slugs = [...new Set(entries.map((e) => e.slug))];
  const products = await db.product.findMany({ where: { slug: { in: slugs } } });
  const map = new Map(products.map((p) => [p.slug, p]));
  const lines: CartLine[] = [];
  for (const entry of entries) {
    const product = map.get(entry.slug);
    if (!product || product.deletedAt) continue; // product removed from catalog
    const unitPrice = resolveUnitPrice(Number(product.price), product.sizes, entry.finish || null);
    lines.push({
      id: guestItemId(entry.slug, entry.finish),
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      material: product.material,
      finish: entry.finish || null,
      unitPrice,
      quantity: entry.quantity,
      lineTotal: unitPrice * entry.quantity,
      freeShippingEligible: product.freeShippingEligible,
    });
  }
  return lines;
}

/** Total item count, used for the header cart badge. */
export async function getCartCount(userId: string): Promise<number> {
  const result = await db.cartItem.aggregate({
    where: { userId },
    _sum: { quantity: true },
  });
  return result._sum.quantity ?? 0;
}
