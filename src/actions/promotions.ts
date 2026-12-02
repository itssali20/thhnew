"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export type PromoState = { error?: string } | undefined;

export async function createPromotion(
  _prev: PromoState,
  formData: FormData
): Promise<PromoState> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "Unauthorized." };

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const badge = String(formData.get("badge") ?? "").trim();
  const promoType = String(formData.get("promoType") ?? "CUSTOM");
  const valueRaw = formData.get("value");
  const weekOf = String(formData.get("weekOf") ?? "").trim();

  if (!title || !description || !badge || !weekOf) {
    return { error: "Title, description, badge, and week date are required." };
  }

  await db.thursdayPromotion.create({
    data: {
      title,
      description,
      badge,
      promoType: promoType as never,
      value: valueRaw ? Number(valueRaw) : null,
      weekOf: new Date(weekOf),
      active: true,
    },
  });

  revalidatePath("/admin/promotions");
  revalidatePath("/");
  redirect("/admin/promotions");
}

export async function togglePromotion(id: string, active: boolean) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return;

  await db.thursdayPromotion.update({ where: { id }, data: { active } });
  revalidatePath("/admin/promotions");
  revalidatePath("/");
}
