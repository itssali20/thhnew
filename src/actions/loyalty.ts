"use server";

import { revalidatePath } from "next/cache";
import type { VipTier } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redeemPointsForCredit, REDEMPTION_OPTIONS } from "@/lib/loyalty";

/** The signed-in member's current tier, or null for guests. Used to gate
 *  members-only products at runtime on statically-rendered product pages. */
export async function getMembershipTier(): Promise<VipTier | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const account = await db.loyaltyAccount.findUnique({
    where: { userId: session.user.id },
    select: { tier: true },
  });
  return account?.tier ?? "MEMBER";
}

export type RedeemState = { ok?: boolean; error?: string; creditAmount?: number } | undefined;

export async function redeemPoints(
  _prev: RedeemState,
  formData: FormData
): Promise<RedeemState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Sign in to redeem points." };

  const raw = Number(formData.get("points"));
  const valid = REDEMPTION_OPTIONS.map((o) => o.points);
  if (!valid.includes(raw as (typeof REDEMPTION_OPTIONS)[number]["points"])) {
    return { error: "Invalid redemption option." };
  }

  const result = await redeemPointsForCredit(session.user.id, raw);
  if (!result.ok) return { error: result.error };

  revalidatePath("/account");
  return { ok: true, creditAmount: result.creditAmount };
}
