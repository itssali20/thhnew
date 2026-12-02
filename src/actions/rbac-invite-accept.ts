"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { signIn } from "@/auth";
import { sendEmailOTP, verifyEmailOTP } from "@/actions/verification";

export type StartVerificationState =
  | { ok: true; email: string; devCode?: string }
  | { ok: false; error: string }
  | undefined;

export type CompleteVerificationState = { error?: string } | undefined;

/** Employee accounts require a stronger password than the storefront's customer signup. */
function validateEmployeePassword(password: string): string | null {
  if (password.length < 10) return "Password must be at least 10 characters.";
  if (!/[A-Z]/.test(password)) return "Password must include at least one uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must include at least one lowercase letter.";
  if (!/[0-9]/.test(password)) return "Password must include at least one number.";
  return null;
}

/** Mask an email for display: "jane.doe@thh.com" -> "ja••••@thh.com". */
function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const shown = local.slice(0, 2);
  return `${shown}${"•".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

type InviteWithEmployee = NonNullable<Awaited<ReturnType<typeof findInvite>>>;

function findInvite(token: string) {
  return db.employeeInvite.findUnique({
    where: { token },
    include: { employee: { include: { user: true } } },
  });
}

async function loadValidInvite(
  token: string
): Promise<{ ok: true; invite: InviteWithEmployee } | { ok: false; error: string }> {
  const invite = await findInvite(token);
  if (!invite) return { ok: false, error: "This invitation link is invalid." };
  if (invite.acceptedAt) return { ok: false, error: "This invitation has already been used. Sign in, or ask a Super Admin for a new link." };
  if (invite.expiresAt < new Date()) return { ok: false, error: "This invitation link has expired. Ask a Super Admin to resend it." };
  // PENDING (a fresh invite) and ACTIVE (an existing employee resetting their
  // password) may both proceed, only a suspended/deactivated account is blocked.
  if (invite.employee.status === "SUSPENDED" || invite.employee.status === "DEACTIVATED") {
    return { ok: false, error: "This account is not active. Contact a Super Admin." };
  }
  return { ok: true, invite };
}

/**
 * Step 1 of employee onboarding, set the password, then email a one-time code.
 * The password is stored now (so nothing is lost between steps), but the invite
 * is NOT marked accepted and the account stays setup-incomplete until the code
 * is verified in completeEmployeeVerification. Re-runnable: if the employee
 * reopens the link, they simply set the password again and get a fresh code.
 */
export async function startEmployeeVerification(
  token: string,
  _prev: StartVerificationState,
  formData: FormData
): Promise<StartVerificationState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const passwordError = validateEmployeePassword(password);
  if (passwordError) return { ok: false, error: passwordError };
  if (password !== confirmPassword) return { ok: false, error: "Passwords do not match." };

  const loaded = await loadValidInvite(token);
  if (!loaded.ok) return { ok: false, error: loaded.error };
  const { invite } = loaded;

  const passwordHash = await bcrypt.hash(password, 10);
  await db.user.update({ where: { id: invite.employee.userId }, data: { passwordHash } });

  const email = invite.employee.user.email;
  const sent = await sendEmailOTP(email);
  if (!sent.ok) return { ok: false, error: sent.error };

  return { ok: true, email: maskEmail(email), ...(sent.devCode ? { devCode: sent.devCode } : {}) };
}

/**
 * Step 2, verify the emailed code, activate the account (marks the invite
 * accepted and stamps emailOtpVerifiedAt so no OTP is ever required again),
 * then sign the employee straight into the admin panel.
 */
export async function completeEmployeeVerification(
  token: string,
  password: string,
  _prev: CompleteVerificationState,
  formData: FormData
): Promise<CompleteVerificationState> {
  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { error: "Enter the 6-digit code we emailed you." };

  const loaded = await loadValidInvite(token);
  if (!loaded.ok) return { error: loaded.error };
  const { invite } = loaded;

  const email = invite.employee.user.email;
  const check = await verifyEmailOTP(email, code);
  if (!check.ok) return { error: check.error };

  await db.$transaction([
    db.employeeInvite.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } }),
    db.employee.update({
      where: { id: invite.employeeId },
      data: {
        emailOtpVerifiedAt: new Date(),
        // A fresh invite starts PENDING; accepting it activates the account.
        // An existing ACTIVE employee resetting their password is unaffected.
        ...(invite.employee.status === "PENDING" ? { status: "ACTIVE" } : {}),
      },
    }),
  ]);

  try {
    await signIn("credentials", { email, password, redirectTo: "/admin" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Account verified, please sign in with your new password." };
    }
    throw error;
  }
  return undefined;
}

/** Resend the one-time code during onboarding (invite link still open). */
export async function resendEmployeeVerification(token: string): Promise<StartVerificationState> {
  const loaded = await loadValidInvite(token);
  if (!loaded.ok) return { ok: false, error: loaded.error };
  const email = loaded.invite.employee.user.email;
  const sent = await sendEmailOTP(email);
  if (!sent.ok) return { ok: false, error: sent.error };
  return { ok: true, email: maskEmail(email), ...(sent.devCode ? { devCode: sent.devCode } : {}) };
}
