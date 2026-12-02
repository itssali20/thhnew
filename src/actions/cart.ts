"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import {
  readGuestCart,
  writeGuestCart,
  parseGuestItemId,
} from "@/lib/guest-cart";

export type CartActionState = {
  ok?: boolean;
  error?: string;
  needsAuth?: boolean;
};

async function getUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

/** Total item count for the header cart badge, works for guests + signed-in users. */
export async function getCartBadgeCount(): Promise<number> {
  const userId = await getUserId();
  if (userId) {
    const { getCartCount } = await import("@/lib/cart");
    return getCartCount(userId);
  }
  const entries = await readGuestCart();
  return entries.reduce((n, e) => n + e.quantity, 0);
}

/** Add a product to cart, works for guests (cookie) and signed-in users (DB). */
export async function addToCart(
  slug: string,
  finish?: string,
  quantity = 1
): Promise<CartActionState> {
  const userId = await getUserId();
  const finishKey = finish ?? "";

  if (!userId) {
    const product = await db.product.findUnique({ where: { slug }, select: { id: true } });
    if (!product) return { error: "Product not found." };
    const entries = await readGuestCart();
    const existing = entries.find((e) => e.slug === slug && e.finish === finishKey);
    if (existing) {
      existing.quantity = Math.min(existing.quantity + quantity, 99);
    } else {
      entries.push({ slug, finish: finishKey, quantity });
    }
    await writeGuestCart(entries);
    revalidatePath("/cart");
    return { ok: true };
  }

  const product = await db.product.findUnique({ where: { slug } });
  if (!product) return { error: "Product not found." };

  await db.cartItem.upsert({
    where: {
      userId_productId_finish: { userId, productId: product.id, finish: finishKey },
    },
    update: { quantity: { increment: quantity } },
    create: { userId, productId: product.id, finish: finishKey, quantity },
  });

  revalidatePath("/cart");
  return { ok: true };
}

/** Set an exact quantity (used by the +/− stepper). */
export async function updateCartItem(
  cartItemId: string,
  quantity: number
): Promise<CartActionState> {
  const guest = parseGuestItemId(cartItemId);

  if (guest) {
    const entries = await readGuestCart();
    if (quantity < 1) {
      await writeGuestCart(
        entries.filter((e) => !(e.slug === guest.slug && e.finish === guest.finish))
      );
    } else {
      const entry = entries.find((e) => e.slug === guest.slug && e.finish === guest.finish);
      if (entry) entry.quantity = Math.min(quantity, 99);
      await writeGuestCart(entries);
    }
    revalidatePath("/cart");
    return { ok: true };
  }

  const userId = await getUserId();
  if (!userId) return { needsAuth: true };

  if (quantity < 1) {
    await db.cartItem.deleteMany({ where: { id: cartItemId, userId } });
  } else {
    await db.cartItem.updateMany({
      where: { id: cartItemId, userId },
      data: { quantity: Math.min(quantity, 99) },
    });
  }

  revalidatePath("/cart");
  return { ok: true };
}

export async function removeCartItem(cartItemId: string): Promise<CartActionState> {
  const guest = parseGuestItemId(cartItemId);

  if (guest) {
    const entries = await readGuestCart();
    await writeGuestCart(
      entries.filter((e) => !(e.slug === guest.slug && e.finish === guest.finish))
    );
    revalidatePath("/cart");
    return { ok: true };
  }

  const userId = await getUserId();
  if (!userId) return { needsAuth: true };

  await db.cartItem.deleteMany({ where: { id: cartItemId, userId } });
  revalidatePath("/cart");
  return { ok: true };
}

export async function clearCart(): Promise<CartActionState> {
  const userId = await getUserId();

  if (!userId) {
    const { clearGuestCart } = await import("@/lib/guest-cart");
    await clearGuestCart();
    revalidatePath("/cart");
    return { ok: true };
  }

  await db.cartItem.deleteMany({ where: { userId } });
  revalidatePath("/cart");
  return { ok: true };
}
