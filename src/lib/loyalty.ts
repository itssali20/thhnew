import "server-only";
import { Prisma, type VipTier } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { sendStoreCreditEmail } from "@/lib/email";
import {
  REDEMPTION_OPTIONS,
  calculateTier,
  earnRateForTier,
} from "@/lib/loyalty-constants";

/**
 * The current visitor's membership tier for server-rendered pages (null for
 * a guest/signed-out visitor). Distinct from the "use server" action
 * getMembershipTier in actions/loyalty.ts, which exists for client
 * components (e.g. MemberGate) to call after mount; this is the synchronous-
 * during-SSR version for a page that needs the tier up front to decide what
 * to even fetch/render (see getVisibleProducts's Early Access filtering).
 */
export async function getViewerTier(): Promise<VipTier | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const account = await db.loyaltyAccount.findUnique({
    where: { userId: session.user.id },
    select: { tier: true },
  });
  return account?.tier ?? "MEMBER";
}

// Re-export pure constants & tier math so existing server-side imports of
// `@/lib/loyalty` keep working. Client components should import the same
// names directly from `@/lib/loyalty-constants` (no server-only guard).
export {
  POINTS_PER_DOLLAR,
  TIER_THRESHOLDS,
  TIER_EARN_RATE,
  TIER_ORDER,
  REDEMPTION_OPTIONS,
  TIER_META,
  calculateTier,
  nextTier,
  nextTierThreshold,
  earnRateForTier,
  tierProgress,
  tierAllows,
} from "@/lib/loyalty-constants";

// ─── Get or create loyalty account ────────────────────────────
export async function getOrCreateLoyaltyAccount(userId: string) {
  return db.loyaltyAccount.upsert({
    where: { userId },
    create: { userId },
    update: {},
    include: {
      transactions: { orderBy: { createdAt: "desc" }, take: 20 },
      storeCredits: {
        where: { remaining: { gt: 0 } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

// ─── Award points for a purchase ──────────────────────────────
export async function awardPoints(
  userId: string,
  orderId: string,
  orderNumber: string,
  orderTotal: number // dollars
): Promise<void> {
  // Earn rate is set by the member's standing *at the time of purchase*, so the
  // tier they earned their way to is the tier that rewards them.
  const existing = await db.loyaltyAccount.findUnique({
    where: { userId },
    select: { tier: true },
  });
  const rate = earnRateForTier(existing?.tier ?? "MEMBER");
  const points = Math.floor(orderTotal * rate);
  if (points <= 0) return;

  const account = await db.loyaltyAccount.upsert({
    where: { userId },
    create: { userId, points, totalEarned: points, totalSpent: orderTotal },
    update: {
      points:       { increment: points },
      totalEarned:  { increment: points },
      totalSpent:   { increment: orderTotal },
    },
  });

  // Re-calculate tier based on updated lifetime spend. The upsert already
  // applied the increment, so `account.totalSpent` is the new running total.
  const newTotalSpent = Number(account.totalSpent);
  const newTier = calculateTier(newTotalSpent);
  const rateLabel = rate === 1 ? "" : ` · ${rate}× points`;

  await Promise.all([
    db.loyaltyAccount.update({
      where: { userId },
      data: { tier: newTier },
    }),
    db.pointTransaction.create({
      data: {
        loyaltyAccountId: account.id,
        type: "EARNED",
        points,
        description: `Order ${orderNumber}${rateLabel}`,
        orderId,
      },
    }),
  ]);
}

// ─── Redeem points for store credit ───────────────────────────
export async function redeemPointsForCredit(
  userId: string,
  pointsToRedeem: number
): Promise<{ ok: true; creditAmount: number } | { ok: false; error: string }> {
  const option = REDEMPTION_OPTIONS.find((o) => o.points === pointsToRedeem);
  if (!option) return { ok: false, error: "Invalid redemption option." };

  const account = await db.loyaltyAccount.findUnique({ where: { userId } });
  if (!account) return { ok: false, error: "Loyalty account not found." };
  if (account.points < pointsToRedeem) return { ok: false, error: "Insufficient points." };

  // Expire the points and issue store credit atomically
  await db.$transaction([
    db.loyaltyAccount.update({
      where: { userId },
      data: { points: { decrement: pointsToRedeem } },
    }),
    db.pointTransaction.create({
      data: {
        loyaltyAccountId: account.id,
        type: "REDEEMED",
        points: -pointsToRedeem,
        description: `Redeemed for $${option.credit} store credit`,
      },
    }),
    db.storeCredit.create({
      data: {
        loyaltyAccountId: account.id,
        amount: option.credit,
        remaining: option.credit,
        reason: `${pointsToRedeem} points redeemed`,
        issuedByName: "Customer (Points Redemption)",
      },
    }),
  ]);

  return { ok: true, creditAmount: option.credit };
}

// ─── Consume store credit for a paid order (FIFO) ─────────────
// Decrements `remaining` across the oldest credits first and logs the spend
// in the points history. Idempotent at the caller: fulfillment only invokes
// this on the single PENDING→PAID transition, so credit is never double-spent.
export async function consumeStoreCredit(
  userId: string,
  amount: number,
  orderNumber: string
): Promise<void> {
  const round2 = (n: number) => Math.round(n * 100) / 100;
  if (amount <= 0) return;

  const account = await db.loyaltyAccount.findUnique({ where: { userId } });
  if (!account) return;

  const credits = await db.storeCredit.findMany({
    where: { loyaltyAccountId: account.id, remaining: { gt: 0 } },
    orderBy: { createdAt: "asc" }, // oldest first
  });

  let toConsume = amount;
  const ops: Prisma.PrismaPromise<unknown>[] = [];
  for (const credit of credits) {
    if (toConsume <= 0) break;
    const take = round2(Math.min(Number(credit.remaining), toConsume));
    ops.push(
      db.storeCredit.update({
        where: { id: credit.id },
        data: { remaining: { decrement: take } },
      })
    );
    toConsume = round2(toConsume - take);
  }

  const consumed = round2(amount - toConsume);
  if (consumed <= 0) return;

  ops.push(
    db.pointTransaction.create({
      data: {
        loyaltyAccountId: account.id,
        type: "ADJUSTED",
        points: 0,
        description: `Store credit −$${consumed.toFixed(2)} applied to Order ${orderNumber}`,
      },
    })
  );

  await db.$transaction(ops);
}

// ─── Read-only loyalty snapshot (for admin display) ───────────
// Never creates an account, returns null if the customer has none.
export async function getLoyaltySummary(userId: string) {
  const account = await db.loyaltyAccount.findUnique({
    where: { userId },
    include: {
      // Full history (not just unused credits) so the admin can see every
      // grant and who issued it, not only the current spendable balance.
      storeCredits: { orderBy: { createdAt: "desc" } },
      transactions: { orderBy: { createdAt: "desc" }, take: 8 },
    },
  });
  if (!account) return null;

  const storeCredit = account.storeCredits.reduce(
    (sum, c) => (Number(c.remaining) > 0 ? sum + Number(c.remaining) : sum),
    0
  );

  return {
    points: account.points,
    tier: account.tier,
    totalEarned: account.totalEarned,
    totalSpent: Number(account.totalSpent),
    storeCredit,
    storeCredits: account.storeCredits,
    transactions: account.transactions,
  };
}

// ─── Reverse points earned on a refunded order ────────────────
// Clamps the balance at zero (the customer may have already redeemed) and
// logs the adjustment. Returns how many points were actually clawed back.
export async function reversePointsForOrder(
  userId: string,
  orderId: string,
  orderNumber: string
): Promise<number> {
  const account = await db.loyaltyAccount.findUnique({ where: { userId } });
  if (!account) return 0;

  const earned = await db.pointTransaction.aggregate({
    where: { loyaltyAccountId: account.id, orderId, type: "EARNED" },
    _sum: { points: true },
  });
  const earnedPoints = earned._sum.points ?? 0;
  if (earnedPoints <= 0) return 0;

  const reverse = Math.min(earnedPoints, account.points);
  if (reverse <= 0) return 0;

  await db.$transaction([
    db.loyaltyAccount.update({
      where: { userId },
      data: { points: { decrement: reverse } },
    }),
    db.pointTransaction.create({
      data: {
        loyaltyAccountId: account.id,
        type: "ADJUSTED",
        points: -reverse,
        description: `Points reversed, Order ${orderNumber} refunded`,
        orderId,
      },
    }),
  ]);

  return reverse;
}

// ─── Grant store credit (THH Credits) to a user ───────────────
// Used by admin to reward Designer Community members (Step 13). Creates the
// loyalty account if needed and logs a BONUS transaction for the audit trail.
// Emails the customer by default; callers that send their own dedicated
// notification (e.g. the birthday gift cron) can pass sendEmail: false to
// avoid a duplicate.
export async function awardStoreCredit(
  userId: string,
  amount: number,
  reason: string,
  opts: { sendEmail?: boolean; issuedByEmployeeId?: string | null; issuedByName?: string } = {}
): Promise<{ ok: true } | { ok: false; error: string }> {
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const value = round2(amount);
  if (!Number.isFinite(value) || value <= 0) {
    return { ok: false, error: "Enter a positive credit amount." };
  }

  const account = await db.loyaltyAccount.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });

  await db.$transaction([
    db.storeCredit.create({
      data: {
        loyaltyAccountId: account.id,
        amount: value,
        remaining: value,
        reason: reason || "THH Credit",
        issuedByEmployeeId: opts.issuedByEmployeeId ?? null,
        issuedByName: opts.issuedByName ?? null,
      },
    }),
    db.pointTransaction.create({
      data: {
        loyaltyAccountId: account.id,
        type: "BONUS",
        points: 0,
        description: `THH Credit +$${value.toFixed(2)}, ${reason || "Awarded"}`,
      },
    }),
  ]);

  if (opts.sendEmail !== false) {
    const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (user) {
      // Awaited, not fire-and-forget: this runs from server actions and cron
      // routes that return right after, and Vercel can freeze the instance
      // the moment that response goes out, killing any promise still in
      // flight (the same class of bug found in the order-email flows).
      await sendStoreCreditEmail({
        to: user.email,
        amount: value,
        reason: reason || "THH Credit",
      }).catch((err) => console.error("[loyalty] store credit email failed:", err));
    }
  }

  return { ok: true };
}

// ─── Manually revoke an unused store credit ────────────────────
// Zeroes out whatever is left of a single credit grant (e.g. issued in
// error, or pulled after sitting unused too long). Already-spent credit
// can't be revoked, there's nothing left to take back; partially-spent
// credit only has its remaining balance revoked, the spent portion stands.
export async function revokeStoreCredit(
  storeCreditId: string,
  revokedByName: string
): Promise<{ ok: true; amountRevoked: number } | { ok: false; error: string }> {
  const credit = await db.storeCredit.findUnique({ where: { id: storeCreditId } });
  if (!credit) return { ok: false, error: "Store credit not found." };
  if (credit.revokedAt) return { ok: false, error: "This credit has already been revoked." };

  const remaining = Number(credit.remaining);
  if (remaining <= 0) return { ok: false, error: "This credit has no remaining balance to revoke." };

  await db.$transaction([
    db.storeCredit.update({
      where: { id: storeCreditId },
      data: { remaining: 0, revokedAt: new Date(), revokedByName },
    }),
    db.pointTransaction.create({
      data: {
        loyaltyAccountId: credit.loyaltyAccountId,
        type: "ADJUSTED",
        points: 0,
        description: `Store credit −$${remaining.toFixed(2)} revoked, ${credit.reason}`,
      },
    }),
  ]);

  return { ok: true, amountRevoked: remaining };
}

// ─── Manually deduct an arbitrary amount of store credit ───────
// Unlike revokeStoreCredit (which zeroes out one specific grant), this pulls
// a chosen dollar amount off the customer's overall balance, oldest grant
// first, e.g. correcting an accidental over-grant or clawing back credit for
// a chargeback. Never goes below what's actually available.
export async function deductStoreCredit(
  userId: string,
  amount: number,
  reason: string
): Promise<{ ok: true; amountDeducted: number } | { ok: false; error: string }> {
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const value = round2(amount);
  if (!Number.isFinite(value) || value <= 0) {
    return { ok: false, error: "Enter a positive amount to deduct." };
  }

  const account = await db.loyaltyAccount.findUnique({ where: { userId } });
  if (!account) return { ok: false, error: "This customer has no store credit." };

  const credits = await db.storeCredit.findMany({
    where: { loyaltyAccountId: account.id, remaining: { gt: 0 } },
    orderBy: { createdAt: "asc" }, // oldest first
  });

  const available = round2(credits.reduce((sum, c) => sum + Number(c.remaining), 0));
  if (available <= 0) return { ok: false, error: "This customer has no store credit." };
  if (value > available) {
    return { ok: false, error: `Only $${available.toFixed(2)} is available to deduct.` };
  }

  let toDeduct = value;
  const ops: Prisma.PrismaPromise<unknown>[] = [];
  for (const credit of credits) {
    if (toDeduct <= 0) break;
    const take = round2(Math.min(Number(credit.remaining), toDeduct));
    ops.push(
      db.storeCredit.update({
        where: { id: credit.id },
        data: { remaining: { decrement: take } },
      })
    );
    toDeduct = round2(toDeduct - take);
  }

  ops.push(
    db.pointTransaction.create({
      data: {
        loyaltyAccountId: account.id,
        type: "ADJUSTED",
        points: 0,
        description: `Store credit −$${value.toFixed(2)} deducted, ${reason || "Manual adjustment"}`,
      },
    })
  );

  await db.$transaction(ops);
  return { ok: true, amountDeducted: value };
}

// ─── Get total available store credit for a user ──────────────
export async function getAvailableStoreCredit(userId: string): Promise<number> {
  const account = await db.loyaltyAccount.findUnique({ where: { userId } });
  if (!account) return 0;

  const credits = await db.storeCredit.aggregate({
    where: { loyaltyAccountId: account.id, remaining: { gt: 0 } },
    _sum: { remaining: true },
  });
  return Number(credits._sum.remaining ?? 0);
}

// ─── Active Thursday promotion ────────────────────────────────
export async function getActiveThursdayPromo() {
  return db.thursdayPromotion.findFirst({
    where: { active: true },
    orderBy: { weekOf: "desc" },
  });
}
