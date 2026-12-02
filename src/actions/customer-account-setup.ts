"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { signIn } from "@/auth";

export type SetCustomerPasswordState = { error?: string } | undefined;

function validatePassword(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  return null;
}

/**
 * Claims a customer account created automatically from a guest checkout, by
 * setting its first real password. Unlike the employee invite flow, there's
 * no OTP step here, a completed purchase to that email address is already a
 * strong signal, and this is a low-privilege storefront account.
 */
export async function setCustomerPassword(
  token: string,
  _prev: SetCustomerPasswordState,
  formData: FormData
): Promise<SetCustomerPasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };
  if (password !== confirmPassword) return { error: "Passwords do not match." };

  const invite = await db.customerAccountInvite.findUnique({
    where: { token },
    include: { user: { select: { email: true, blocked: true } } },
  });
  if (!invite) return { error: "This link is invalid." };
  if (invite.acceptedAt) return { error: "This link has already been used. Sign in instead." };
  if (invite.expiresAt < new Date()) return { error: "This link has expired. Contact support to have a new one sent." };
  if (invite.user.blocked) return { error: "This account is not available. Contact support if you believe this is a mistake." };

  const passwordHash = await bcrypt.hash(password, 10);
  await db.$transaction([
    db.user.update({ where: { id: invite.userId }, data: { passwordHash } }),
    db.customerAccountInvite.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } }),
  ]);

  try {
    await signIn("credentials", { email: invite.user.email, password, redirectTo: "/account" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Password set successfully, please sign in." };
    }
    throw error;
  }
  return undefined;
}
