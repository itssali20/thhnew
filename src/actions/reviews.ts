"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { storeUpload } from "@/lib/upload";
import {
  PURCHASED_STATUSES,
  MAX_REVIEW_IMAGES,
  MAX_REVIEW_BODY,
  MIN_REVIEW_BODY,
  reviewerDisplayName,
} from "@/lib/reviews";
import {
  getReviewableProducts,
  getOwnReviews,
  type ReviewableItem,
  type OwnReview,
} from "@/lib/reviews-db";

export type SubmitReviewResult = { ok: true } | { ok: false; error: string };

/**
 * Submit a product review. Enforces verified purchase, the user must have
 * the product in a completed order. One review per user per product, and
 * reviews are final once submitted, no editing afterward. Handles up to
 * MAX_REVIEW_IMAGES uploads.
 */
export async function submitReview(formData: FormData): Promise<SubmitReviewResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Please sign in to leave a review." };
  const userId = session.user.id;

  const productId = String(formData.get("productId") ?? "").trim();
  const rating = Number(formData.get("rating"));
  const title = String(formData.get("title") ?? "").trim().slice(0, 120) || null;
  const body = String(formData.get("body") ?? "").trim();

  if (!productId) return { ok: false, error: "Missing product." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Please choose a star rating from 1 to 5." };
  }
  if (body.length < MIN_REVIEW_BODY) {
    return { ok: false, error: `Please write at least ${MIN_REVIEW_BODY} characters.` };
  }
  const cleanBody = body.slice(0, MAX_REVIEW_BODY);

  // Verified purchase: the user must own a completed order containing this
  // product. We also use that order to snapshot the reviewer's city.
  const purchase = await db.order.findFirst({
    where: {
      userId,
      status: { in: [...PURCHASED_STATUSES] },
      items: { some: { productId } },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, city: true, fullName: true },
  });
  if (!purchase) {
    return { ok: false, error: "Only verified buyers can review this product." };
  }

  const existing = await db.review.findUnique({
    where: { userId_productId: { userId, productId } },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, error: "You've already reviewed this product, reviews can't be edited once submitted." };
  }

  const files = formData
    .getAll("images")
    .filter((f): f is File => f instanceof File && f.size > 0)
    .slice(0, MAX_REVIEW_IMAGES);

  const uploadedUrls: string[] = [];
  for (const file of files) {
    const res = await storeUpload(file, `review-${Date.now()}`);
    if (res.ok) uploadedUrls.push(res.url);
    else return { ok: false, error: res.error };
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { name: true } });
  const authorName = reviewerDisplayName(user?.name ?? purchase.fullName);

  await db.review.create({
    data: {
      productId,
      userId,
      orderId: purchase.id,
      rating,
      title,
      body: cleanBody,
      images: uploadedUrls,
      authorName,
      city: purchase.city || null,
      verified: true,
      status: "PUBLISHED",
    },
  });

  const product = await db.product.findUnique({
    where: { id: productId },
    select: { slug: true },
  });
  if (product?.slug) revalidatePath(`/products/${product.slug}`);
  revalidatePath("/account");
  revalidatePath("/admin/reviews");

  return { ok: true };
}

export type ReviewEligibility = {
  signedIn: boolean;
  canReview: boolean;
  alreadyReviewed: boolean;
};

/**
 * Whether the current viewer may write a review for a product. Kept as a
 * client-callable action so the product page itself stays static (no cookies)
 * and only this check renders dynamically.
 */
export async function getReviewEligibility(productId: string): Promise<ReviewEligibility> {
  const session = await auth();
  if (!session?.user?.id) return { signedIn: false, canReview: false, alreadyReviewed: false };

  const [purchase, existing] = await Promise.all([
    db.order.findFirst({
      where: {
        userId: session.user.id,
        status: { in: [...PURCHASED_STATUSES] },
        items: { some: { productId } },
      },
      select: { id: true },
    }),
    db.review.findUnique({
      where: { userId_productId: { userId: session.user.id, productId } },
      select: { id: true },
    }),
  ]);

  return {
    signedIn: true,
    canReview: !!purchase && !existing,
    alreadyReviewed: !!existing,
  };
}

/** Products this user can review but hasn't, full purchased set (account tab). */
export async function getMyReviewableProducts(): Promise<ReviewableItem[]> {
  const session = await auth();
  if (!session?.user?.id) return [];
  return getReviewableProducts(session.user.id, false);
}

/** Delivered-and-unreviewed products, drives the post-delivery review popup. */
export async function getPendingReviewPrompts(): Promise<ReviewableItem[]> {
  const session = await auth();
  if (!session?.user?.id) return [];
  return getReviewableProducts(session.user.id, true);
}

/** The signed-in user's own reviews (shown read-only in the account tab). */
export async function getMyReviews(): Promise<OwnReview[]> {
  const session = await auth();
  if (!session?.user?.id) return [];
  return getOwnReviews(session.user.id);
}

/** Customer deletes their own review. */
export async function deleteMyReview(reviewId: string): Promise<{ ok: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Please sign in." };

  const review = await db.review.findUnique({
    where: { id: reviewId },
    select: { userId: true, product: { select: { slug: true } } },
  });
  if (!review || review.userId !== session.user.id) {
    return { ok: false, error: "Review not found." };
  }

  await db.review.delete({ where: { id: reviewId } });

  if (review.product?.slug) revalidatePath(`/products/${review.product.slug}`);
  revalidatePath("/account");
  revalidatePath("/admin/reviews");
  return { ok: true };
}
