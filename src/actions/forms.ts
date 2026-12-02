"use server";

import { db } from "@/lib/db";
import { contactSchema, newsletterSchema } from "@/lib/validations";

export type FormState = { ok?: boolean; error?: string } | undefined;

export async function submitContact(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  await db.contactSubmission.create({ data: parsed.data });
  return { ok: true };
}

export async function subscribeNewsletter(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = newsletterSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // upsert = idempotent: subscribing twice won't error on the unique email.
  await db.newsletterSubscriber.upsert({
    where: { email: parsed.data.email },
    update: {},
    create: { email: parsed.data.email },
  });
  return { ok: true };
}
