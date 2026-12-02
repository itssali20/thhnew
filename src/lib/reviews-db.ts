import "server-only";
import { db } from "@/lib/db";
import {
  PURCHASED_STATUSES,
  emptySummary,
  type PublicReview,
  type ReviewSummary,
} from "@/lib/reviews";

/** Published reviews for a product (by DB product id), newest first. */
export async function getProductReviews(productId: string): Promise<PublicReview[]> {
  const reviews = await db.review.findMany({
    where: { productId, status: "PUBLISHED" },
    orderBy: [{ createdAt: "desc" }],
  });
  return reviews.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    images: r.images,
    authorName: r.authorName,
    city: r.city,
    verified: r.verified,
    createdAt: r.createdAt.toISOString(),
  }));
}

/** Aggregate rating + distribution for a product (published reviews only). */
export async function getReviewSummary(productId: string): Promise<ReviewSummary> {
  const rows = await db.review.groupBy({
    by: ["rating"],
    where: { productId, status: "PUBLISHED" },
    _count: { rating: true },
  });
  if (rows.length === 0) return emptySummary();

  const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let total = 0;
  let count = 0;
  for (const row of rows) {
    const n = row._count.rating;
    distribution[row.rating] = n;
    total += row.rating * n;
    count += n;
  }
  return { count, average: count ? total / count : 0, distribution };
}

/**
 * Resolve a storefront product slug (the static product id) to the DB product,
 * returning its id, reviews are keyed by DB product id.
 */
export async function productIdForSlug(slug: string): Promise<string | null> {
  const product = await db.product.findUnique({ where: { slug }, select: { id: true } });
  return product?.id ?? null;
}

export type ReviewableItem = {
  productId: string;
  slug: string;
  name: string;
  image: string;
  orderId: string;
  orderNumber: string;
  deliveredAt: string | null;
  purchasedAt: string;
};

/**
 * Products a user has purchased (in a completed order) and NOT yet reviewed.
 * `deliveredOnly` narrows to delivered orders, used to drive the post-delivery
 * review popup. The account "Reviews" tab uses the full purchased set.
 */
export async function getReviewableProducts(
  userId: string,
  deliveredOnly = false
): Promise<ReviewableItem[]> {
  const orders = await db.order.findMany({
    where: {
      userId,
      status: deliveredOnly ? "DELIVERED" : { in: [...PURCHASED_STATUSES] },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      orderNumber: true,
      deliveredAt: true,
      createdAt: true,
      items: {
        where: { productId: { not: null } },
        select: {
          productId: true,
          name: true,
          image: true,
          product: { select: { slug: true } },
        },
      },
    },
  });

  const reviewed = new Set(
    (
      await db.review.findMany({ where: { userId }, select: { productId: true } })
    ).map((r) => r.productId)
  );

  const seen = new Set<string>();
  const out: ReviewableItem[] = [];
  for (const order of orders) {
    for (const item of order.items) {
      const pid = item.productId;
      if (!pid || !item.product) continue;
      if (reviewed.has(pid) || seen.has(pid)) continue;
      seen.add(pid);
      out.push({
        productId: pid,
        slug: item.product.slug,
        name: item.name,
        image: item.image,
        orderId: order.id,
        orderNumber: order.orderNumber,
        deliveredAt: order.deliveredAt?.toISOString() ?? null,
        purchasedAt: order.createdAt.toISOString(),
      });
    }
  }
  return out;
}

export type OwnReview = {
  id: string;
  productId: string;
  slug: string | null;
  productName: string;
  productImage: string | null;
  rating: number;
  title: string | null;
  body: string;
  images: string[];
  status: string;
  createdAt: string;
};

/** A user's own submitted reviews (any status) for the account Reviews tab. */
export async function getOwnReviews(userId: string): Promise<OwnReview[]> {
  const reviews = await db.review.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { product: { select: { slug: true, name: true, image: true } } },
  });
  return reviews.map((r) => ({
    id: r.id,
    productId: r.productId,
    slug: r.product?.slug ?? null,
    productName: r.product?.name ?? "Product",
    productImage: r.product?.image ?? null,
    rating: r.rating,
    title: r.title,
    body: r.body,
    images: r.images,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
  }));
}
