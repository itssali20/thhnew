"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized");
  return session.user;
}

async function revalidateForReview(productId: string) {
  const product = await db.product.findUnique({
    where: { id: productId },
    select: { slug: true },
  });
  if (product?.slug) revalidatePath(`/products/${product.slug}`);
  revalidatePath("/admin/reviews");
}

/** Toggle a review between PUBLISHED and HIDDEN (moderation). */
export async function setReviewStatus(
  reviewId: string,
  status: "PUBLISHED" | "HIDDEN"
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const review = await db.review.update({
    where: { id: reviewId },
    data: { status },
    select: { productId: true },
  });
  await revalidateForReview(review.productId);
  return { ok: true };
}

/** Permanently delete a review. */
export async function deleteReview(
  reviewId: string
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const review = await db.review.delete({
    where: { id: reviewId },
    select: { productId: true },
  });
  await revalidateForReview(review.productId);
  return { ok: true };
}
