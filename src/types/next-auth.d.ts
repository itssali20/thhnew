import type { DefaultSession } from "next-auth";

/**
 * Module augmentation, teaches TypeScript that our session/JWT
 * carry an `id` and `role` in addition to the defaults.
 */
declare module "next-auth" {
  interface User {
    role?: "USER" | "ADMIN";
    /** "Remember Me" checkbox at login, controls how long the session JWT stays valid. */
    remember?: boolean;
  }

  interface Session {
    user: {
      id: string;
      role: "USER" | "ADMIN";
      /** JWT issued-at (seconds), compared against Employee.sessionsInvalidAt for force-logout. */
      iat?: number;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: "USER" | "ADMIN";
    iat?: number;
    remember?: boolean;
  }
}
