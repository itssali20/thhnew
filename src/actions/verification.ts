"use server";

import { randomInt } from "crypto";
import { db } from "@/lib/db";
import { sendVerificationCodeEmail } from "@/lib/email";

export type VerifyResult =
  | { ok: true; devCode?: string }
  | { ok: false; error: string };

/** Generate a 6-digit OTP, persist it, and email it to the address. */
export async function sendEmailOTP(email: string): Promise<VerifyResult> {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const code = randomInt(100000, 1000000).toString();
  const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // Upsert: one active OTP per email at a time.
  await db.verificationToken.deleteMany({ where: { identifier: email } });
  await db.verificationToken.create({
    data: { identifier: email, token: code, expires },
  });

  const isDev = process.env.NODE_ENV === "development";

  try {
    await sendVerificationCodeEmail(email, code);
  } catch (err) {
    console.error("[verification] OTP email failed:", err);
    // In dev, surface the code so the flow stays testable without delivery.
    if (isDev) {
      console.log(`[verification] OTP for ${email}: ${code}`);
      return { ok: true, devCode: code };
    }
    return {
      ok: false,
      error:
        "We couldn't send your verification code. Please check the email address and try again.",
    };
  }

  return { ok: true };
}

/** Validate the OTP. Returns ok and deletes the token on success. */
export async function verifyEmailOTP(
  email: string,
  code: string
): Promise<VerifyResult> {
  const record = await db.verificationToken.findFirst({
    where: { identifier: email, token: code.trim() },
  });

  if (!record) {
    return { ok: false, error: "Incorrect code. Please check and try again." };
  }

  if (record.expires < new Date()) {
    await db.verificationToken.deleteMany({ where: { identifier: email } });
    return { ok: false, error: "This code has expired. Request a new one." };
  }

  await db.verificationToken.deleteMany({ where: { identifier: email } });
  return { ok: true };
}
