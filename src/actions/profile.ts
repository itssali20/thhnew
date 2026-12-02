"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export type ProfileState = { ok?: boolean; error?: string } | undefined;

/**
 * Update the signed-in user's name, phone, and default shipping address, 
 * the "Profile" tab in /account. Address is upserted as their default
 * (isDefault: true); any previous default is demoted so there's only ever one.
 */
export async function updateProfile(
  _prev: ProfileState,
  formData: FormData
): Promise<ProfileState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Please sign in." };
  const userId = session.user.id;

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const dateOfBirthRaw = String(formData.get("dateOfBirth") ?? "").trim();
  const line1 = String(formData.get("line1") ?? "").trim();
  const line2 = String(formData.get("line2") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const state = String(formData.get("state") ?? "").trim();
  const postalCode = String(formData.get("postalCode") ?? "").trim();
  const country = String(formData.get("country") ?? "").trim() || "United States";

  if (!name) return { error: "Name is required." };

  const hasAddress = !!(line1 || city || postalCode);
  if (hasAddress && (!line1 || !city || !postalCode)) {
    return { error: "Fill in street address, city, and postal code, or leave all three blank." };
  }

  const parsedDob = dateOfBirthRaw ? new Date(dateOfBirthRaw) : null;
  if (dateOfBirthRaw && (!parsedDob || isNaN(parsedDob.getTime()))) {
    return { error: "Enter a valid date of birth." };
  }

  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { name, phone: phone || null, dateOfBirth: parsedDob },
    });

    if (!hasAddress) return;

    const existing = await tx.address.findFirst({
      where: { userId, isDefault: true },
      select: { id: true },
    });

    if (existing) {
      await tx.address.update({
        where: { id: existing.id },
        data: { fullName: name, line1, line2: line2 || null, city, state: state || null, postalCode, country, phone: phone || null },
      });
    } else {
      await tx.address.create({
        data: {
          userId,
          label: "Home",
          fullName: name,
          line1,
          line2: line2 || null,
          city,
          state: state || null,
          postalCode,
          country,
          phone: phone || null,
          isDefault: true,
        },
      });
    }
  });

  revalidatePath("/account");
  revalidatePath(`/admin/customers/${userId}`);
  revalidatePath("/admin/customers");
  return { ok: true };
}
