"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export type WishlistActionState = {
  ok?: boolean;
  wishlisted?: boolean;
  error?: string;
  needsAuth?: boolean;
};

async function getUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

/** Add if absent, remove if present, one button toggles both ways. */
export async function toggleWishlist(slug: string): Promise<WishlistActionState> {
  const userId = await getUserId();
  if (!userId) return { needsAuth: true };

  const product = await db.product.findUnique({ where: { slug } });
  if (!product) return { error: "Product not found." };

  const existing = await db.wishlistItem.findUnique({
    where: { userId_productId: { userId, productId: product.id } },
  });

  if (existing) {
    await db.wishlistItem.delete({ where: { id: existing.id } });
    revalidatePath("/wishlist");
    return { ok: true, wishlisted: false };
  }

  await db.wishlistItem.create({ data: { userId, productId: product.id } });
  revalidatePath("/wishlist");
  return { ok: true, wishlisted: true };
}

export async function removeWishlistItem(
  wishlistItemId: string
): Promise<WishlistActionState> {
  const userId = await getUserId();
  if (!userId) return { needsAuth: true };

  await db.wishlistItem.deleteMany({ where: { id: wishlistItemId, userId } });
  revalidatePath("/wishlist");
  return { ok: true };
}
