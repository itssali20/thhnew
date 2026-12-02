import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js config.
 * Contains NO database or bcrypt code, so it can run in middleware (Edge runtime).
 * The Credentials provider (which needs Prisma) is added in `auth.ts`.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
  callbacks: {
    // Route protection, runs in middleware on every matched request.
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const role = auth?.user?.role;
      const { pathname } = nextUrl;

      if (pathname.startsWith("/admin")) {
        return isLoggedIn && role === "ADMIN";
      }
      if (pathname.startsWith("/account")) {
        return isLoggedIn;
      }
      return true;
    },
    // Persist id + role into the JWT at sign-in…
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role ?? "USER";
        // Stamp issued-at explicitly (in addition to Auth.js's own claim) so a
        // Super Admin's "Force Logout" always has a reliable timestamp to
        // compare against, regardless of JWT library internals.
        token.iat = Math.floor(Date.now() / 1000);
        // "Remember Me" at login, read by the custom jwt.encode in auth.ts to
        // pick how long this token stays valid.
        token.remember = user.remember !== false;
      }
      return token;
    },
    // …and expose them on the session object read by the app.
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as "USER" | "ADMIN") ?? "USER";
        session.user.iat = token.iat as number | undefined;
      }
      return session;
    },
  },
  providers: [], // populated in auth.ts
} satisfies NextAuthConfig;
