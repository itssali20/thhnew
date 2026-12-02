import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getOrCreateLoyaltyAccount, tierProgress } from "@/lib/loyalty";
import { getReviewableProducts, getOwnReviews } from "@/lib/reviews-db";
import { TIER_LABEL } from "@/lib/trade-constants";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import RecommendedForYou from "@/components/loyalty/RecommendedForYou";
import AccountDashboard from "@/components/account/AccountDashboard";

export const metadata: Metadata = { title: "My Account, THH Living" };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { tab } = await searchParams;

  const [user, loyalty] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          include: { items: { include: { product: { select: { slug: true } } } } },
          where: { status: { not: "PENDING" } },
        },
        warranties: { orderBy: { registeredAt: "desc" } },
        returns: {
          orderBy: { createdAt: "desc" },
          include: { items: true, order: { select: { orderNumber: true } } },
        },
      },
    }),
    getOrCreateLoyaltyAccount(session.user.id),
  ]);

  if (!user) redirect("/login");

  const [reviewable, myReviews, tradeAccount, defaultAddress] = await Promise.all([
    getReviewableProducts(user.id, false),
    getOwnReviews(user.id),
    db.tradeAccount.findUnique({
      where: { userId: user.id },
      select: { status: true, tier: true, discountPercent: true },
    }),
    db.address.findFirst({
      where: { userId: user.id, isDefault: true },
      select: { line1: true, line2: true, city: true, state: true, postalCode: true, country: true },
    }),
  ]);

  const totalSpent = Number(loyalty.totalSpent);
  const progress = tierProgress(loyalty.tier, totalSpent);
  const totalStoreCredit = loyalty.storeCredits.reduce((sum, c) => sum + Number(c.remaining), 0);

  const data = {
    user: {
      id: user.id,
      firstName: user.name?.split(" ")[0] ?? "there",
      name: user.name ?? "",
      email: user.email,
      phone: user.phone,
      dateOfBirth: user.dateOfBirth?.toISOString().slice(0, 10) ?? null,
      role: user.role,
      address: defaultAddress
        ? {
            line1: defaultAddress.line1,
            line2: defaultAddress.line2,
            city: defaultAddress.city,
            state: defaultAddress.state,
            postalCode: defaultAddress.postalCode,
            country: defaultAddress.country,
          }
        : null,
    },
    tier: loyalty.tier,
    progress,
    totalSpent,
    points: loyalty.points,
    totalEarned: loyalty.totalEarned,
    storeCredits: loyalty.storeCredits.map((c) => ({
      id: c.id,
      reason: c.reason,
      remaining: Number(c.remaining),
    })),
    totalStoreCredit,
    transactions: loyalty.transactions.map((tx) => ({
      id: tx.id,
      description: tx.description,
      type: tx.type,
      points: tx.points,
      createdAt: tx.createdAt.toISOString(),
    })),
    orders: user.orders.map((o) => {
      const first = o.items[0];
      return {
        orderNumber: o.orderNumber,
        status: o.status,
        createdAt: o.createdAt.toISOString(),
        deliveredAt: o.deliveredAt?.toISOString() ?? null,
        itemCount: o.items.length,
        total: Number(o.total),
        firstProductSlug: first?.product?.slug ?? null,
        firstProductName: first?.name ?? null,
      };
    }),
    warranties: user.warranties.map((w) => ({
      id: w.id,
      productName: w.productName,
      orderNumber: w.orderNumber,
      purchaseDate: w.purchaseDate.toISOString(),
      registeredAt: w.registeredAt.toISOString(),
      // Coverage duration varies by product type and isn't finalized yet, so
      // we no longer assert a fixed end date, only an explicit admin-set
      // EXPIRED/CLAIMED status changes what the customer sees.
      coverageUntil: null as string | null,
      expired: w.status === "EXPIRED",
      status: w.status,
      firstName: w.firstName,
      lastName: w.lastName,
    })),
    returns: user.returns.map((r) => ({
      returnNumber: r.returnNumber,
      orderNumber: r.order.orderNumber,
      status: r.status,
      resolution: r.resolution,
      createdAt: r.createdAt.toISOString(),
      itemCount: r.items.reduce((sum, it) => sum + it.quantity, 0),
      refundAmount: r.refundAmount != null ? Number(r.refundAmount) : null,
      trackingNumber: r.trackingNumber,
      hasLabel: !!r.labelUrl,
      labelUrl: r.labelUrl,
    })),
    reviewable,
    myReviews,
    trade:
      tradeAccount?.status === "APPROVED" && tradeAccount.tier
        ? { tierLabel: TIER_LABEL[tradeAccount.tier], discountPercent: tradeAccount.discountPercent }
        : null,
    recommended: <RecommendedForYou userId={user.id} tier={loyalty.tier} />,
    initialTab: tab ?? "overview",
  };

  return (
    <>
      <Header />
      <main className="bg-ivory min-h-screen pt-27.5 lg:pt-30 text-ink">
        <section className="px-6 lg:px-14 py-12 lg:py-16">
          <div className="max-w-[1240px] mx-auto">
            <AccountDashboard {...data} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
