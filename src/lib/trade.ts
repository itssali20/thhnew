import "server-only";
import { TradeType } from "@prisma/client";
import { db } from "@/lib/db";
import { DIRECTORY_TYPES } from "@/lib/trade-constants";

const DIRECTORY_ENUM = [...DIRECTORY_TYPES] as TradeType[];

/** The caller's trade account, or null if they never applied. */
export async function getTradeAccount(userId: string) {
  return db.tradeAccount.findUnique({ where: { userId } });
}

/** Approved member's automatic checkout discount (0 if none / not approved). */
export async function getTradeDiscount(userId: string): Promise<number> {
  const account = await db.tradeAccount.findUnique({
    where: { userId },
    select: { status: true, discountPercent: true },
  });
  if (!account || account.status !== "APPROVED") return 0;
  return Math.min(Math.max(account.discountPercent, 0), 100);
}

/** Public designer directory (Step 13), approved, public, directory types. */
export async function getDesignerDirectory() {
  const accounts = await db.tradeAccount.findMany({
    where: {
      status: "APPROVED",
      isPublic: true,
      type: { in: DIRECTORY_ENUM },
    },
    orderBy: { approvedAt: "desc" },
    include: { user: { select: { id: true, name: true } } },
  });

  // Attach a portfolio cover + counts per designer.
  const withMeta = await Promise.all(
    accounts.map(async (a) => {
      const [project, count, likeAgg] = await Promise.all([
        db.designProject.findFirst({
          where: { userId: a.userId, featured: true },
          orderBy: { likes: "desc" },
          include: { photos: { take: 1 } },
        }),
        db.designProject.count({ where: { userId: a.userId, featured: true } }),
        db.designProject.aggregate({
          where: { userId: a.userId, featured: true },
          _sum: { likes: true },
        }),
      ]);
      return {
        account: a,
        cover: project?.photos[0]?.url ?? null,
        projectCount: count,
        totalLikes: likeAgg._sum.likes ?? 0,
      };
    })
  );

  return withMeta;
}

/** A single public designer profile + portfolio (Step 13). */
export async function getDesignerProfile(userId: string) {
  const account = await db.tradeAccount.findUnique({
    where: { userId },
    include: { user: { select: { id: true, name: true } } },
  });
  if (!account || account.status !== "APPROVED" || !account.isPublic) return null;

  const portfolio = await db.designProject.findMany({
    where: { userId, featured: true },
    orderBy: [{ likes: "desc" }, { createdAt: "desc" }],
    include: { photos: { take: 1 } },
  });

  const totalLikes = portfolio.reduce((sum, p) => sum + p.likes, 0);

  return { account, portfolio, totalLikes };
}

/** Leads captured on a designer's own designs (Step 13, "Receive Leads"). */
export async function getDesignerLeads(userId: string) {
  return db.designProject.findMany({
    where: { userId, leadEmail: { not: null } },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      spaceType: true,
      leadName: true,
      leadEmail: true,
      leadPhone: true,
      updatedAt: true,
    },
    take: 50,
  });
}
