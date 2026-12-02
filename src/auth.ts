import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { encode as defaultJwtEncode } from "next-auth/jwt";
import bcrypt from "bcryptjs";
import { authenticator } from "otplib";
import { authConfig } from "./auth.config";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validations";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

// "Remember Me" session lengths, in seconds.
const REMEMBERED_SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days, Auth.js's own default
const UNREMEMBERED_SESSION_MAX_AGE = 24 * 60 * 60; // 1 day, when the box is unchecked

/** Signalled back to the login form so it can prompt for a 2FA code and re-submit. */
class TwoFactorRequiredError extends CredentialsSignin {
  code = "TWO_FACTOR_REQUIRED";
}

/** Signalled back to the login form so it can show a specific "account blocked" message. */
class AccountBlockedError extends CredentialsSignin {
  code = "ACCOUNT_BLOCKED";
}

/** Employee set a password but never completed first-login email-OTP verification. */
class SetupIncompleteError extends CredentialsSignin {
  code = "SETUP_INCOMPLETE";
}

/**
 * Full Auth.js instance (Node runtime, has DB + bcrypt access).
 * Exports:
 *  - handlers : the GET/POST route handlers for /api/auth/*
 *  - auth     : read the session in Server Components / actions
 *  - signIn   : programmatic login (used by the login form action)
 *  - signOut  : programmatic logout
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
   trustHost: true,
  jwt: {
    // Vary how long the session JWT stays cryptographically valid based on
    // the "Remember Me" checkbox stamped onto the token at sign-in (see
    // auth.config.ts's jwt() callback). Unchecked sessions expire in a day
    // even though the cookie itself is still sent by the browser for longer,
    // Auth.js's own decode already rejects an expired token on every request.
    encode(params) {
      const remember = (params.token as { remember?: boolean } | undefined)?.remember;
      return defaultJwtEncode({
        ...params,
        maxAge: remember === false ? UNREMEMBERED_SESSION_MAX_AGE : REMEMBERED_SESSION_MAX_AGE,
      });
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        code: { label: "2FA Code", type: "text" },
        remember: { label: "Remember Me", type: "text" },
      },
      async authorize(credentials) {
        // 1. Validate shape
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        // 2. Look up the user
        const { email, password } = parsed.data;
        const user = await db.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;

        // 3. Blocked customers can't sign in at all, set by an admin from
        // the Customers panel for improper conduct (fraud, abuse, etc.).
        if (user.role === "USER" && user.blocked) throw new AccountBlockedError();

        // 4. Employee-specific security gates (customers have no Employee row,
        // so none of this applies to storefront accounts).
        const employee =
          user.role === "ADMIN" ? await db.employee.findUnique({ where: { userId: user.id } }) : null;

        if (employee) {
          // SUSPENDED/DEACTIVATED are blocked outright. PENDING (invited, not
          // yet accepted) is allowed to fall through to the password check and
          // the first-login gate below, which gives a specific, actionable
          // "finish your invite" message instead of a generic auth failure.
          if (employee.status === "SUSPENDED" || employee.status === "DEACTIVATED") return null;
          if (employee.lockedUntil && employee.lockedUntil > new Date()) return null;
        }

        // 5. Verify password against the stored bcrypt hash
        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
          if (employee) {
            const attempts = employee.failedLoginAttempts + 1;
            await db.employee.update({
              where: { id: employee.id },
              data: {
                failedLoginAttempts: attempts,
                lockedUntil:
                  attempts >= MAX_FAILED_ATTEMPTS
                    ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000)
                    : employee.lockedUntil,
              },
            });
          }
          return null;
        }

        // 6. First-login gate, a newly-invited employee must finish email-OTP
        // verification (from their invite link) before a normal password login
        // works. Existing employees who've logged in before (lastLoginAt set)
        // predate this field and are never gated.
        if (employee && !employee.emailOtpVerifiedAt && !employee.lastLoginAt) {
          throw new SetupIncompleteError();
        }

        // 7. Optional two-factor step, only ever required for employees who
        // have explicitly turned it on.
        if (employee?.twoFactorEnabled) {
          const code = String(credentials?.code ?? "").trim();
          if (!code) throw new TwoFactorRequiredError();
          const secret = employee.twoFactorSecret;
          if (!secret || !authenticator.check(code, secret)) return null;
        }

        // 8. Success, reset lockout counters and record the login.
        if (employee) {
          await db.employee.update({
            where: { id: employee.id },
            data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
          });
        }

        // 9. Return the minimal user object stored in the JWT
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          // Defaults to remembered (long session) unless explicitly unchecked.
          remember: credentials?.remember !== "false",
        };
      },
    }),
  ],
});
