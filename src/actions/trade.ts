"use server";

import { revalidatePath } from "next/cache";
import { TradeType } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { TRADE_TYPES } from "@/lib/trade-constants";
import { sendTradeApplicationReceivedEmail } from "@/lib/email";
import { notifyModule } from "@/lib/rbac/notifications";

export type TradeState = { ok?: boolean; error?: string; needsAuth?: boolean } | undefined;

const VALID_TYPES = TRADE_TYPES.map((t) => t.value) as string[];

function clean(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

/** Step 14, apply to the THH Trade program. Requires a signed-in user. */
export async function applyForTrade(
  _prev: TradeState,
  formData: FormData
): Promise<TradeState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { needsAuth: true };

  const type = clean(formData, "type");
  const companyName = clean(formData, "companyName");
  const website = clean(formData, "website");
  const phone = clean(formData, "phone");
  const license = clean(formData, "license");
  const location = clean(formData, "location");
  const bio = clean(formData, "bio");

  if (!VALID_TYPES.includes(type)) return { error: "Choose your professional category." };
  if (!companyName) return { error: "Enter your company or studio name." };

  const existing = await db.tradeAccount.findUnique({ where: { userId } });
  if (existing?.status === "APPROVED") {
    return { error: "Your trade account is already approved." };
  }

  const data = {
    type: type as TradeType,
    companyName,
    website: website || null,
    phone: phone || null,
    license: license || null,
    location: location || null,
    bio: bio || null,
    // Re-applying after a rejection resets the review.
    status: "PENDING" as const,
  };

  await db.tradeAccount.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });

  if (session.user.email) {
    void sendTradeApplicationReceivedEmail({
      to: session.user.email,
      name: session.user.name?.split(" ")[0] ?? "there",
      companyName,
    });
  }

  void notifyModule("TRADE_PROGRAM", {
    title: existing ? "Trade application resubmitted" : "New trade application",
    body: companyName,
    link: "/admin/trade",
  });

  revalidatePath("/account/trade");
  revalidatePath("/trade");
  revalidatePath("/admin/trade");
  return { ok: true };
}

/** Step 13, approved members edit their public designer profile. */
export async function updateTradeProfile(
  _prev: TradeState,
  formData: FormData
): Promise<TradeState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { needsAuth: true };

  const account = await db.tradeAccount.findUnique({ where: { userId } });
  if (!account) return { error: "No trade account found." };
  if (account.status !== "APPROVED") {
    return { error: "Your account is still under review." };
  }

  const companyName = clean(formData, "companyName");
  if (!companyName) return { error: "Company or studio name is required." };

  await db.tradeAccount.update({
    where: { userId },
    data: {
      companyName,
      website: clean(formData, "website") || null,
      phone: clean(formData, "phone") || null,
      location: clean(formData, "location") || null,
      bio: clean(formData, "bio") || null,
      avatarUrl: clean(formData, "avatarUrl") || null,
      isPublic: formData.get("isPublic") === "on",
    },
  });

  revalidatePath("/account/trade");
  revalidatePath("/designers");
  revalidatePath(`/designers/${userId}`);
  return { ok: true };
}
