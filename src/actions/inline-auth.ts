"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { signIn } from "@/auth";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validations";

export type InlineAuthResult = { ok: true } | { ok: false; error: string };

/**
 * Sign in without redirecting away, used by in-page modals (e.g. the warranty
 * auth gate) that must keep the user on the current page so pending form data
 * isn't lost. Returns a plain result instead of throwing a redirect.
 */
export async function inlineSignIn(
  email: string,
  password: string
): Promise<InlineAuthResult> {
  const parsed = loginSchema.safeParse({ email, password });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "Invalid email or password." };
    }
    throw error;
  }
}

/**
 * Create an account and sign in, without redirecting. Email is treated as
 * already OTP-verified by the caller (the modal verifies before calling this).
 */
export async function inlineSignUp(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<InlineAuthResult> {
  const name = input.name?.trim();
  const email = input.email?.trim().toLowerCase();
  const password = input.password ?? "";

  if (!name || name.length < 2) return { ok: false, error: "Please enter your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return { ok: false, error: "An account with this email already exists. Sign in instead." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await db.user.create({
    data: {
      name,
      email,
      passwordHash,
      phone: input.phone || null,
      emailVerified: new Date(),
    },
  });

  try {
    await signIn("credentials", { email, password, redirect: false });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "Account created, please sign in." };
    }
    throw error;
  }
}
