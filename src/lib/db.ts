import { PrismaClient } from "@prisma/client";

// Reuse a single PrismaClient across hot-reloads in development.
// Without this, every reload opens new DB connections until the pool is exhausted.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
