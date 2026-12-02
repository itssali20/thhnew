"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { warrantySchema } from "@/lib/validations";
import { sendWarrantyConfirmationEmail } from "@/lib/email";
import { notifyModule } from "@/lib/rbac/notifications";

export type WarrantyResult =
  | { ok: true; linkedExisting: boolean }
  | { ok: false; fieldErrors: Record<string, string[]> }
  | { ok: false; error: string };

/**
 * Register a product, no account required. The registration is connected to
 * a customer account whenever possible: if signed in, it's tied to that
 * session immediately; if not, we still link it automatically when an
 * existing account matches the submitted email (`linkedExisting: true`), so a
 * guest who mistakenly registers while signed out doesn't lose the
 * connection. A genuinely new customer with no account yet still registers
 * successfully, see claimGuestWarranties() for how that gets linked
 * retroactively if they create an account afterward.
 */
export async function registerWarranty(formData: FormData): Promise<WarrantyResult> {
  const raw = {
    firstName:       formData.get("firstName"),
    lastName:        formData.get("lastName"),
    email:           formData.get("email"),
    phone:           formData.get("phone") || undefined,
    orderNumber:     formData.get("orderNumber"),
    productName:     formData.get("productName"),
    sku:             formData.get("sku") || undefined,
    serialNumber:    formData.get("serialNumber") || undefined,
    placeOfPurchase: formData.get("placeOfPurchase"),
    purchaseDate:    formData.get("purchaseDate"),
  };

  const parsed = warrantySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const session = await auth();
  const data = parsed.data;

  let userId: string | null = session?.user?.id ?? null;
  let linkedExisting = false;
  if (!userId) {
    const existingAccount = await db.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existingAccount) {
      userId = existingAccount.id;
      linkedExisting = true;
    }
  }

  try {
    await db.warrantyRegistration.create({
      data: {
        userId,
        firstName:       data.firstName,
        lastName:        data.lastName,
        email:           data.email,
        phone:           data.phone ?? null,
        orderNumber:     data.orderNumber,
        productName:     data.productName,
        sku:             data.sku ?? null,
        serialNumber:    data.serialNumber ?? null,
        placeOfPurchase: data.placeOfPurchase,
        purchaseDate:    new Date(data.purchaseDate),
        status:          "ACTIVE",
      },
    });

    const emailData = {
      firstName:    data.firstName,
      lastName:     data.lastName,
      email:        data.email,
      orderNumber:  data.orderNumber,
      productName:  data.productName,
      purchaseDate: data.purchaseDate,
    };

    // Fire-and-forget, don't block registration on the email send.
    void sendWarrantyConfirmationEmail(emailData);

    void notifyModule("WARRANTIES", {
      title: "New warranty registration",
      body: `${data.productName} · ${data.orderNumber}`,
      link: "/admin/warranty",
    });
    void notifyModule("PRODUCT_REGISTRATION", {
      title: "New product registration",
      body: `${data.productName} · ${data.orderNumber}`,
      link: "/admin/warranty",
    });

    return { ok: true, linkedExisting };
  } catch (err) {
    console.error("[warranty] registration error:", err);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

/**
 * Retroactively connect any guest product registrations to the signed-in
 * customer's account, matched by email. Called right after sign-in/sign-up
 * from the warranty form's optional "save to my account" prompt, so a
 * registration made before the account existed still ends up linked.
 */
export async function claimGuestWarranties(): Promise<{ claimed: number }> {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return { claimed: 0 };

  const result = await db.warrantyRegistration.updateMany({
    where: { userId: null, email: { equals: session.user.email, mode: "insensitive" } },
    data: { userId: session.user.id },
  });
  return { claimed: result.count };
}
