"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { loginSchema, registerSchema } from "@/lib/validations";

export type AuthState = { error?: string; needsTwoFactor?: boolean } | undefined;

/**
 * Log an existing user in. On success, signIn throws a redirect, /admin for
 * employees (role ADMIN), /account for everyone else. Employees with 2FA
 * enabled get a second round-trip: the first submit (no code) surfaces
 * `needsTwoFactor` so the form can reveal the code field and re-submit.
 */
export async function login(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const code = String(formData.get("code") ?? "").trim() || undefined;
  // Checkboxes are only present in FormData when checked, absent when not.
  const remember = formData.get("remember") === "on";

  const parsed = loginSchema.safeParse({ email, password });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  // Route employees straight to the admin panel, customers to their account.
  const account = await db.user.findUnique({ where: { email: parsed.data.email }, select: { role: true } });
  const redirectTo = account?.role === "ADMIN" ? "/admin" : "/account";

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      remember: remember ? "true" : "false",
      ...(code ? { code } : {}),
      redirectTo,
    });
  } catch (error) {
    // signIn throws a redirect on success, let that propagate.
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin" && (error as { code?: string }).code === "TWO_FACTOR_REQUIRED") {
        return { needsTwoFactor: true };
      }
      if (error.type === "CredentialsSignin" && (error as { code?: string }).code === "ACCOUNT_BLOCKED") {
        return { error: "This account has been blocked. Contact support if you believe this is a mistake." };
      }
      if (error.type === "CredentialsSignin" && (error as { code?: string }).code === "SETUP_INCOMPLETE") {
        return { error: "Finish setting up your account first, open the invitation link we emailed you to verify with a one-time code." };
      }
      return { error: "Invalid email or password." };
    }
    throw error;
  }
  return undefined;
}

/** Create a new account (phone required, address optional), then sign the user in. */
export async function register(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { name, email, password, phone, dateOfBirth, line1, line2, city, state, postalCode, country } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const hasAddress = !!(line1 && city && postalCode);
  const parsedDob = dateOfBirth ? new Date(dateOfBirth) : null;

  await db.user.create({
    data: {
      name,
      email,
      passwordHash,
      phone,
      dateOfBirth: parsedDob && !isNaN(parsedDob.getTime()) ? parsedDob : null,
      emailVerified: new Date(), // OTP was verified before this step
      ...(hasAddress && {
        addresses: {
          create: {
            label: "Home",
            fullName: name,
            line1: line1!,
            line2: line2 || null,
            city: city!,
            postalCode: postalCode!,
            country: country || "United States",
            phone: phone || null,
            isDefault: true,
          },
        },
      }),
    },
  });

  try {
    await signIn("credentials", { email, password, redirectTo: "/account" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Account created. Please sign in." };
    }
    throw error;
  }
  return undefined;
}

/** Sign out and return home. */
export async function logout() {
  await signOut({ redirectTo: "/" });
}