import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

// Middleware runs on the Edge runtime → uses the DB-free edge config.
// The `authorized` callback in auth.config.ts decides who may pass.
export default NextAuth(authConfig).auth;

export const config = {
  // Only run middleware on protected sections (keeps everything else fast).
  matcher: ["/account/:path*", "/admin/:path*"],
};
