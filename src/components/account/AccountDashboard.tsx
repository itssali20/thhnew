"use client";

import { useState, useActionState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { logout } from "@/actions/auth";
import { updateProfile } from "@/actions/profile";
import { deleteMyReview } from "@/actions/reviews";
import { formatPrice, customerCode } from "@/lib/utils";
import type { ReviewableItem, OwnReview } from "@/lib/reviews-db";
import Stars from "@/components/reviews/Stars";
import ReviewForm from "@/components/reviews/ReviewForm";
import ReviewModal from "@/components/reviews/ReviewModal";
import {
  TIER_META,
  TIER_ORDER,
  REDEMPTION_OPTIONS,
  type TierProgress,
} from "@/lib/loyalty-constants";
import {
  RETURN_STATUS_META,
  RESOLUTION_LABEL,
  trackingUrl,
  returnEligibility,
} from "@/lib/returns";
import VipBadge from "@/components/loyalty/VipBadge";
import RedeemForm from "@/components/loyalty/RedeemForm";
import type { VipTier, ReturnStatus, ReturnResolution } from "@prisma/client";

type WarrantyStatus = "ACTIVE" | "EXPIRED" | "CLAIMED";

export type AccountData = {
  user: {
    id: string;
    firstName: string;
    name: string;
    email: string;
    phone: string | null;
    dateOfBirth: string | null;
    role: string;
    address: { line1: string; line2: string | null; city: string; state: string | null; postalCode: string; country: string } | null;
  };
  tier: VipTier;
  progress: TierProgress;
  totalSpent: number;
  points: number;
  totalEarned: number;
  storeCredits: { id: string; reason: string; remaining: number }[];
  totalStoreCredit: number;
  transactions: { id: string; description: string; type: string; points: number; createdAt: string }[];
  orders: {
    orderNumber: string;
    status: string;
    createdAt: string;
    deliveredAt: string | null;
    itemCount: number;
    total: number;
    firstProductSlug: string | null;
    firstProductName: string | null;
  }[];
  warranties: {
    id: string;
    productName: string;
    orderNumber: string;
    purchaseDate: string;
    registeredAt: string;
    coverageUntil: string | null;
    expired: boolean;
    status: WarrantyStatus;
    firstName: string;
    lastName: string;
  }[];
  returns: {
    returnNumber: string;
    orderNumber: string;
    status: ReturnStatus;
    resolution: ReturnResolution;
    createdAt: string;
    itemCount: number;
    refundAmount: number | null;
    trackingNumber: string | null;
    hasLabel: boolean;
    labelUrl: string | null;
  }[];
  reviewable: ReviewableItem[];
  myReviews: OwnReview[];
  trade: { tierLabel: string; discountPercent: number } | null;
  recommended: ReactNode;
  initialTab: string;
};

const RETURN_TONE: Record<string, string> = {
  amber: "text-amber-700 bg-amber-50 border-amber-200",
  blue: "text-blue-700 bg-blue-50 border-blue-200",
  indigo: "text-indigo-700 bg-indigo-50 border-indigo-200",
  purple: "text-purple-700 bg-purple-50 border-purple-200",
  emerald: "text-emerald-700 bg-emerald-50 border-emerald-200",
  red: "text-red-600 bg-red-50 border-red-200",
  stone: "text-ink-muted bg-ivory-soft border-line-light",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  PAID: "Confirmed",
  IN_PRODUCTION: "In Production",
  SENT_TO_WAREHOUSE: "Processing",
  DISPATCHED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Canceled",
};

const STATUS_COLOR: Record<string, string> = {
  PAID: "text-emerald-700 bg-emerald-50 border-emerald-200",
  IN_PRODUCTION: "text-blue-700 bg-blue-50 border-blue-200",
  SENT_TO_WAREHOUSE: "text-blue-700 bg-blue-50 border-blue-200",
  DISPATCHED: "text-purple-700 bg-purple-50 border-purple-200",
  DELIVERED: "text-ink bg-line-light border-line-light",
  CANCELLED: "text-red-600 bg-red-50 border-red-200",
  PENDING: "text-ink-muted bg-ivory-soft border-line-light",
};

const WARRANTY_COLOR: Record<WarrantyStatus, string> = {
  ACTIVE: "text-emerald-700 bg-emerald-50 border-emerald-200",
  EXPIRED: "text-ink-muted bg-ivory-soft border-line-light",
  CLAIMED: "text-amber-700 bg-amber-50 border-amber-200",
};

const TX_LABEL: Record<string, string> = {
  EARNED: "Earned",
  REDEEMED: "Redeemed",
  BONUS: "Bonus",
  ADJUSTED: "Adjusted",
};

const cardCls =
  "bg-white border border-line-light rounded-2xl p-7 lg:p-8 shadow-[0_4px_32px_rgba(40,30,15,0.06)]";
const headingCls =
  "text-[12px] tracking-[0.35em] uppercase font-semibold text-ink-muted mb-6";

/** Displays a customer's account number with a one-click copy button, so it's easy to read out or paste into a support chat. */
function CopyableCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable, ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-2 rounded-full border border-line-light bg-ivory-soft px-3 py-1 text-[12px] text-ink-muted hover:border-gold-ink hover:text-gold-ink transition-colors"
      title="Copy account ID"
    >
      <span className="font-mono tracking-wide">{code}</span>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {copied ? <path d="M20 6 9 17l-5-5" /> : <><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>}
      </svg>
      {copied && <span className="text-[11px] text-emerald-600">Copied</span>}
    </button>
  );
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}
function fmtShort(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

/* ── Sidebar icons ── */
const ICONS: Record<string, ReactNode> = {
  overview: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" /></svg>
  ),
  orders: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><path d="M3 6h18M16 10a4 4 0 0 1-8 0" /></svg>
  ),
  membership: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m12 2 3 6.5 7 .9-5 4.9 1.2 7L12 18l-6.4 3.3L6.8 14 2 9.4l7-.9L12 2Z" /></svg>
  ),
  rewards: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="8" width="18" height="13" rx="2" /><path d="M12 8v13M3 12h18M12 8a3 3 0 1 0-3-3M12 8a3 3 0 1 1 3-3" /></svg>
  ),
  warranties: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
  ),
  returns: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7v6h6" /><path d="M3 13a9 9 0 1 0 3-7.7L3 8" /></svg>
  ),
  reviews: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.5l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.3l-5.8 3.05 1.1-6.46-4.69-4.58 6.49-.94L12 2.5z" /></svg>
  ),
  designs: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z" /><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" /><path d="M2 2l7.586 7.586" /><circle cx="11" cy="11" r="2" /></svg>
  ),
  profile: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="7" r="4" /><path d="M5.5 21a6.5 6.5 0 0 1 13 0" /></svg>
  ),
  trade: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 7h-9M14 17H5M17 3l3 3-3 3M7 21l-3-3 3-3" /></svg>
  ),
  admin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 4 5v6c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V5l-8-3z" /></svg>
  ),
};

type TabItem = { id: string; label: string };

export default function AccountDashboard(data: AccountData) {
  const validTabs = ["overview", "orders", "membership", "rewards", "warranties", "returns", "reviews", "profile"];
  const [tab, setTab] = useState(
    validTabs.includes(data.initialTab) ? data.initialTab : "overview"
  );

  // Admins don't shop, the customer panels (points, warranties, orders, etc.)
  // aren't relevant. Show a focused admin entry instead. (Placed after hooks to
  // keep hook order stable.)
  const isAdmin = data.user.role === "ADMIN";

  function select(id: string) {
    setTab(id);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", id === "overview" ? "/account" : `/account?tab=${id}`);
    }
  }

  const primaryTabs: TabItem[] = [
    { id: "overview", label: "My Account" },
    { id: "orders", label: "Orders" },
    { id: "membership", label: "Membership" },
    { id: "rewards", label: "Points & Rewards" },
    { id: "warranties", label: "Warranties" },
    { id: "returns", label: "Returns" },
    { id: "reviews", label: "Reviews" },
    { id: "profile", label: "My Details" },
  ];

  const activeWarranties = data.warranties.filter((w) => w.status === "ACTIVE" && !w.expired).length;

  if (isAdmin) return <AdminAccountView data={data} />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 lg:gap-12">
      {/* ── Sidebar (desktop) ── */}
      <aside className="hidden lg:block">
        <div className="sticky top-28 space-y-6">
          <div className="bg-white border border-line-light rounded-2xl p-5 shadow-[0_4px_32px_rgba(40,30,15,0.06)]">
            <div className="flex items-center gap-3 px-2 pb-4 mb-2 border-b border-line-light">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-ink/10 text-gold-ink font-serif text-[18px]">
                {data.user.firstName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-ink truncate">{data.user.name || data.user.firstName}</p>
                <p className="text-[11px] text-ink-muted truncate">{data.user.email}</p>
              </div>
            </div>
            {data.trade && (
              <Link
                href="/account/trade"
                className="mb-2 flex items-center justify-between rounded-lg bg-gold-ink/10 px-3 py-2 hover:bg-gold-ink/15 transition-colors"
              >
                <span className="text-[11px] tracking-[0.1em] uppercase font-semibold text-gold-ink">{data.trade.tierLabel}</span>
                <span className="text-[11px] font-medium text-gold-ink">{data.trade.discountPercent}% off</span>
              </Link>
            )}
            <p className="px-2 mb-3 text-[10px] tracking-[0.28em] uppercase font-semibold text-ink-dim">
              Quick Links
            </p>
            <nav className="space-y-1">
              {primaryTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => select(t.id)}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
                    tab === t.id
                      ? "bg-gold-ink/10 text-ink"
                      : "text-ink-muted hover:bg-ivory-soft hover:text-ink"
                  }`}
                >
                  {tab === t.id && <span className="absolute left-0 h-5 w-[3px] rounded-r bg-gold-ink" />}
                  <span className={`h-[18px] w-[18px] shrink-0 ${tab === t.id ? "text-gold-ink" : "text-ink-dim group-hover:text-ink"}`}>
                    {ICONS[t.id]}
                  </span>
                  {t.label}
                </button>
              ))}

              <div className="my-2 border-t border-line-light" />

              <SidebarLink href="/account/designs" icon={ICONS.designs} label="My Designs" />
              <SidebarLink href="/account/trade" icon={ICONS.trade} label="Trade Program" />
              {data.user.role === "ADMIN" && (
                <SidebarLink href="/admin" icon={ICONS.admin} label="Admin Panel" />
              )}
            </nav>

            <form action={logout} className="mt-3 border-t border-line-light pt-3">
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium text-ink-muted hover:bg-red-50 hover:text-red-600 transition-colors"
              >
                <span className="h-[18px] w-[18px] shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
                </span>
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* ── Mobile tab bar ── */}
      <div className="lg:hidden -mx-6 px-6 overflow-x-auto">
        <div className="flex gap-2 pb-1 min-w-max">
          {primaryTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => select(t.id)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-[12px] tracking-[0.06em] font-semibold border transition-colors ${
                tab === t.id
                  ? "bg-gold-ink text-white border-gold-ink"
                  : "bg-white text-ink-muted border-line-light"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Mobile sign out ── */}
      <form action={logout} className="lg:hidden -mt-2">
        <button
          type="submit"
          className="flex items-center gap-2 text-[12px] tracking-[0.14em] uppercase font-semibold text-ink-muted hover:text-red-600 transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
          Sign Out
        </button>
      </form>

      {/* ── Content ── */}
      <div className="min-w-0">
        {tab === "overview" && <OverviewTab data={data} activeWarranties={activeWarranties} onGo={select} />}
        {tab === "orders" && <OrdersTab data={data} />}
        {tab === "membership" && <MembershipTab data={data} />}
        {tab === "rewards" && <RewardsTab data={data} />}
        {tab === "warranties" && <WarrantiesTab data={data} />}
        {tab === "returns" && <ReturnsTab data={data} />}
        {tab === "reviews" && <ReviewsTab data={data} />}
        {tab === "profile" && <ProfileTab data={data} />}
      </div>
    </div>
  );
}

/* ── Admin view, no customer panels, just the admin entry ── */
function AdminAccountView({ data }: { data: AccountData }) {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-10">
        <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-ink mb-3">Administrator</p>
        <h1 className="font-serif text-4xl lg:text-[52px] font-normal tracking-tight text-ink leading-[1.05]">
          Welcome, {data.user.firstName}.
        </h1>
      </div>

      <div className="bg-white border border-line-light rounded-2xl p-8 lg:p-10 shadow-[0_4px_32px_rgba(40,30,15,0.06)] text-center">
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-gold-ink/10 text-gold-ink mb-6">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 4 5v6c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V5l-8-3z" /></svg>
        </span>
        <h2 className="font-serif text-2xl font-normal text-ink mb-2">You&apos;re signed in as an administrator</h2>
        <p className="text-[15px] text-ink-muted leading-relaxed max-w-md mx-auto mb-8">
          Manage orders, returns, products, designs, customers and more from the admin panel.
        </p>
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 bg-ink text-ivory text-[11px] tracking-[0.22em] uppercase font-semibold px-9 py-4 rounded-lg hover:bg-gold-ink transition-colors"
        >
          Go to Admin Panel
          <span>→</span>
        </Link>
      </div>

      <form action={logout} className="mt-6 text-center">
        <button type="submit" className="text-[12px] tracking-[0.2em] uppercase font-medium text-ink-muted hover:text-ink transition-colors">
          Sign Out
        </button>
      </form>
    </div>
  );
}

function SidebarLink({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium text-ink-muted hover:bg-ivory-soft hover:text-ink transition-colors"
    >
      <span className="h-[18px] w-[18px] shrink-0 text-ink-dim group-hover:text-ink">{icon}</span>
      {label}
      <span className="ml-auto text-ink-dim">→</span>
    </Link>
  );
}

/* ── Section header ── */
function TabHead({ eyebrow, title, action }: { eyebrow: string; title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8 pb-6 border-b border-line-light">
      <div>
        <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-ink mb-3">{eyebrow}</p>
        <h1 className="font-serif text-4xl lg:text-[52px] font-light tracking-tight text-ink leading-[1.05]">{title}</h1>
      </div>
      {action}
    </div>
  );
}

/* ── Overview ── */
function OverviewTab({ data, activeWarranties, onGo }: { data: AccountData; activeWarranties: number; onGo: (id: string) => void }) {
  const stats = [
    { label: "Points Balance", value: data.points.toLocaleString(), sub: `${data.totalEarned.toLocaleString()} earned`, tab: "rewards" },
    { label: "Store Credit", value: formatPrice(data.totalStoreCredit), sub: "Use at checkout", tab: "rewards" },
    { label: "Membership", value: TIER_META[data.tier].label, sub: TIER_META[data.tier].badge, tab: "membership" },
    { label: "Active Warranties", value: activeWarranties.toString(), sub: `${data.warranties.length} total`, tab: "warranties" },
  ];

  return (
    <div className="space-y-12">
      <TabHead eyebrow="My Account" title={`Welcome, ${data.user.firstName}.`} />

      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold-ink/10 text-gold-ink font-serif text-[26px]">
              {data.user.firstName.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="font-serif text-[26px] font-light text-ink leading-tight">{data.user.name || data.user.firstName}</p>
              <p className="text-[14px] text-ink-muted">{data.user.email}</p>
              {data.user.phone && <p className="text-[13px] text-ink-muted">{data.user.phone}</p>}
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[11px] tracking-[0.12em] uppercase text-ink-dim">Account ID</span>
                <CopyableCode code={customerCode(data.user.id)} />
              </div>
              {data.trade && (
                <Link
                  href="/account/trade"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gold-ink/10 border border-gold-ink/30 px-3 py-1 text-[11px] tracking-[0.1em] uppercase font-semibold text-gold-ink hover:bg-gold-ink/15 transition-colors"
                >
                  {data.trade.tierLabel} · {data.trade.discountPercent}% off
                </Link>
              )}
            </div>
          </div>
          <div className="flex flex-col items-start sm:items-end gap-2">
            <VipBadge tier={data.tier} size="md" />
            <Link href="/membership" className="text-[11px] tracking-[0.2em] uppercase font-medium text-ink-muted hover:text-gold-ink transition-colors">
              View Benefits →
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => onGo(s.tab)}
            className="text-left bg-white border border-line-light rounded-2xl p-6 shadow-[0_4px_24px_rgba(40,30,15,0.05)] hover:border-gold-ink/40 hover:shadow-[0_6px_28px_rgba(40,30,15,0.09)] transition-all"
          >
            <p className="text-[11px] tracking-[0.2em] uppercase font-semibold text-ink-muted mb-3">{s.label}</p>
            <p className="font-serif text-[20px] sm:text-[26px] lg:text-[30px] font-light text-ink leading-none truncate">{s.value}</p>
            <p className="text-[12px] text-ink-dim mt-2">{s.sub}</p>
          </button>
        ))}
      </div>

      {data.recommended}
    </div>
  );
}

/* ── Orders ── */
function OrdersTab({ data }: { data: AccountData }) {
  return (
    <div>
      <TabHead eyebrow="History" title="Your Orders" />
      {data.orders.length === 0 ? (
        <div className={`${cardCls} text-center py-14`}>
          <p className="font-serif italic text-xl text-ink-muted mb-6">You haven&apos;t placed an order yet.</p>
          <Link href="/collections" className="inline-block bg-ink text-ivory text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-ink transition-colors">
            Explore Collections
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {data.orders.map((order) => {
            const cancelled = order.status === "CANCELLED";
            const eligibility = returnEligibility({ status: order.status, deliveredAt: order.deliveredAt ? new Date(order.deliveredAt) : null });
            return (
              <div
                key={order.orderNumber}
                className="bg-white border border-line-light rounded-2xl p-6 lg:p-7 shadow-[0_2px_16px_rgba(40,30,15,0.04)]"
              >
                <div className="flex items-center justify-between mb-3">
                  <Link
                    href={`/order/${order.orderNumber}`}
                    className="text-[13px] tracking-[0.18em] uppercase font-semibold text-ink hover:text-gold-ink transition-colors"
                  >
                    {order.orderNumber}
                  </Link>
                  <span className={`text-[11px] tracking-[0.16em] uppercase font-semibold px-2.5 py-1 rounded-full border ${STATUS_COLOR[order.status] ?? "text-ink-muted bg-ivory border-line-light"}`}>
                    {STATUS_LABELS[order.status] ?? order.status}
                  </span>
                </div>
                <p className="text-[13px] text-ink-muted mb-4">
                  {order.deliveredAt
                    ? `Delivered ${fmtDate(order.deliveredAt)}`
                    : `Ordered ${fmtDate(order.createdAt)}`}
                </p>
                {order.firstProductName && (
                  <p className="text-[14px] text-ink font-medium mb-4 truncate">
                    {order.firstProductName}
                    {order.itemCount > 1 && <span className="text-ink-muted font-normal"> + {order.itemCount - 1} more</span>}
                  </p>
                )}
                <div className="flex items-center justify-between py-4 border-y border-line-light mb-4">
                  <p className="text-[13px] text-ink-muted">{order.itemCount} item{order.itemCount !== 1 ? "s" : ""}</p>
                  <p className="text-[16px] font-medium text-ink">{formatPrice(order.total)}</p>
                </div>

                {/* Amazon-style order actions */}
                {!cancelled && (
                  <div className="flex flex-wrap gap-2">
                    <OrderAction href="/contact" label="Get product support" />
                    {order.firstProductSlug && (
                      <OrderAction href={`/products/${order.firstProductSlug}`} label="Buy it again" primary />
                    )}
                    <OrderAction href={`/order/${order.orderNumber}`} label="Track package" />
                    <OrderAction href={`/order/${order.orderNumber}/invoice`} label="View invoice" />
                    {eligibility.eligible ? (
                      <OrderAction href={`/account/returns/new?order=${order.orderNumber}`} label="Return or replace items" />
                    ) : (
                      eligibility.reason && (
                        <span
                          title={eligibility.reason}
                          className="text-[11.5px] font-medium px-3.5 py-2 rounded-full border border-line-light text-ink-muted/50 cursor-not-allowed"
                        >
                          {eligibility.reason}
                        </span>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function OrderAction({ href, label, primary }: { href: string; label: string; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={`text-[11.5px] font-medium px-3.5 py-2 rounded-full border transition-colors ${
        primary
          ? "bg-gold-ink/10 border-gold-ink/40 text-gold-ink hover:bg-gold-ink hover:text-white hover:border-gold-ink"
          : "border-line-light text-ink-muted hover:border-ink/30 hover:text-ink"
      }`}
    >
      {label}
    </Link>
  );
}

/* ── Membership ── */
function MembershipTab({ data }: { data: AccountData }) {
  const { progress } = data;
  return (
    <div className="space-y-10">
      <TabHead
        eyebrow="Standing"
        title="Membership"
        action={
          <Link href="/membership" className="text-[11px] tracking-[0.2em] uppercase font-medium text-gold-ink border-b border-gold-ink/40 pb-0.5 hover:border-gold-ink transition-colors">
            Compare all tiers →
          </Link>
        }
      />

      <div className={cardCls}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-4">
            <VipBadge tier={data.tier} size="lg" />
          </div>
          <span className="text-[10px] tracking-[0.22em] uppercase font-semibold text-white bg-gold-ink px-3 py-1.5 rounded-full">Active</span>
        </div>
        <p className="text-[15px] text-ink-muted leading-[1.7] mb-6 max-w-xl">{TIER_META[data.tier].description}</p>
        {progress.isMax ? (
          <p className="text-[14px] text-gold-ink font-medium">✦ Congratulations, you have reached our highest membership level.</p>
        ) : (
          <div className="max-w-xl">
            <p className="text-[14px] text-ink font-medium mb-3">
              You are <span className="text-gold-ink">{formatPrice(progress.remaining)}</span> away from {progress.nextLabel} status.
            </p>
            <div className="flex justify-between text-[12px] text-ink-muted mb-2.5">
              <span>{formatPrice(data.totalSpent)} lifetime spend</span>
              <span>{formatPrice(progress.nextThreshold!)}</span>
            </div>
            <div className="h-1.5 bg-line-light rounded-full overflow-hidden">
              <div className="h-1.5 bg-gold-ink rounded-full transition-all" style={{ width: `${progress.pct}%` }} />
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {TIER_ORDER.map((tier) => {
          const meta = TIER_META[tier];
          const isActive = data.tier === tier;
          return (
            <div key={tier} className={`rounded-2xl p-7 border transition-all ${isActive ? "bg-white border-gold-ink/40 shadow-[0_4px_32px_rgba(40,30,15,0.08)]" : "bg-white border-line-light opacity-55"}`}>
              <div className="flex items-center justify-between mb-4">
                <VipBadge tier={tier} size="sm" showMetal={false} />
                {isActive && <span className="text-[10px] tracking-[0.22em] uppercase font-semibold text-gold-ink">Current</span>}
              </div>
              <p className="text-[11px] tracking-[0.14em] uppercase text-ink-muted mb-4">{meta.requirement}</p>
              <ul className="space-y-2.5">
                {meta.perks.map((perk) => (
                  <li key={perk} className="text-[13px] text-ink flex gap-2.5 leading-snug">
                    <span className="text-gold-ink shrink-0 mt-0.5">✦</span>
                    {perk}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── Rewards ── */
function RewardsTab({ data }: { data: AccountData }) {
  const toNext = REDEMPTION_OPTIONS[0].points - data.points;
  return (
    <div className="space-y-10">
      <TabHead eyebrow="Rewards" title="Points & Credit" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${cardCls} flex flex-col justify-between`}>
          <div>
            <p className={headingCls}>Points Balance</p>
            <p className="font-serif text-[36px] sm:text-[48px] lg:text-[68px] font-light text-ink leading-none mb-3">{data.points.toLocaleString()}</p>
            <p className="text-[13px] text-ink-muted">{data.totalEarned.toLocaleString()} total earned &middot; $1&nbsp;=&nbsp;1 point</p>
          </div>
          <p className="text-[13px] text-gold-ink font-medium mt-5">
            {toNext > 0 ? `${toNext.toLocaleString()} points away from $${REDEMPTION_OPTIONS[0].credit} credit` : "You can redeem your points below ↓"}
          </p>
        </div>

        <div className={`${cardCls} flex flex-col justify-between`}>
          <div>
            <p className={headingCls}>Store Credit</p>
            <p className="font-serif text-[36px] sm:text-[48px] lg:text-[68px] font-light text-gold-ink leading-none mb-3">{formatPrice(data.totalStoreCredit)}</p>
            <p className="text-[13px] text-ink-muted">Available to use at checkout</p>
          </div>
          {data.storeCredits.length > 0 && (
            <div className="mt-5 space-y-2 border-t border-line-light pt-4">
              {data.storeCredits.map((c) => (
                <div key={c.id} className="flex justify-between text-[13px]">
                  <span className="text-ink-muted">{c.reason}</span>
                  <span className="text-ink font-medium">{formatPrice(c.remaining)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
        <div>
          <h2 className={headingCls}>Redeem Points</h2>
          <RedeemForm currentPoints={data.points} />
        </div>
        <div>
          <h2 className={headingCls}>Points History</h2>
          {data.transactions.length === 0 ? (
            <div className={`${cardCls} text-center py-10`}>
              <p className="text-[15px] text-ink-muted">Place your first order to start earning points.</p>
            </div>
          ) : (
            <div className="border border-line-light rounded-2xl overflow-hidden divide-y divide-line-light">
              {data.transactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between px-6 py-4 bg-white hover:bg-ivory-soft transition-colors">
                  <div>
                    <p className="text-[14px] text-ink leading-snug">{tx.description}</p>
                    <p className="text-[12px] text-ink-muted mt-0.5">{TX_LABEL[tx.type] ?? tx.type} &middot; {fmtShort(tx.createdAt)}</p>
                  </div>
                  <span className={`text-[15px] font-medium tabular-nums ${tx.points > 0 ? "text-gold-ink" : "text-ink-muted"}`}>
                    {tx.points > 0 ? "+" : ""}{tx.points.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Warranties ── */
function WarrantiesTab({ data }: { data: AccountData }) {
  return (
    <div>
      <TabHead
        eyebrow="Coverage"
        title="My Warranties"
        action={
          <Link href="/warranty" className="bg-ink text-white text-[11px] tracking-[0.2em] uppercase font-medium px-7 py-3.5 rounded-lg hover:bg-gold-ink transition-colors">
            + Register Warranty
          </Link>
        }
      />

      {data.warranties.length === 0 ? (
        <div className={`${cardCls} text-center py-14`}>
          <div className="w-14 h-14 rounded-full bg-gold-ink/10 flex items-center justify-center mx-auto mb-6 text-gold-ink">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
          </div>
          <p className="font-serif italic text-xl text-ink-muted mb-6">You haven&apos;t registered any warranties yet.</p>
          <Link href="/warranty" className="inline-block bg-ink text-white text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-4 hover:bg-gold-ink transition-colors">
            Register a Warranty
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {data.warranties.map((w) => (
            <div key={w.id} className={cardCls}>
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <p className="text-[17px] font-medium text-ink leading-snug">{w.productName}</p>
                  <p className="text-[12px] font-mono text-gold-ink mt-1">{w.orderNumber}</p>
                </div>
                <span className={`shrink-0 text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full border ${WARRANTY_COLOR[w.status]}`}>
                  {w.status}
                </span>
              </div>
              <dl className="space-y-3 border-t border-line-light pt-5">
                <WRow label="Registered to" value={`${w.firstName} ${w.lastName}`} />
                <WRow label="Purchase Date" value={fmtDate(w.purchaseDate)} />
                <WRow
                  label="Coverage"
                  value={w.coverageUntil ? fmtDate(w.coverageUntil) : "Varies by product, see Warranty Policy"}
                  accent={!w.expired}
                  muted={w.expired}
                />
                <WRow label="Registered On" value={fmtDate(w.registeredAt)} />
              </dl>
              {!w.expired && w.status === "ACTIVE" && (
                <p className="mt-5 flex items-center gap-2 text-[12.5px] text-emerald-700">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                  Under active warranty coverage.
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <p className="mt-10 text-[13.5px] text-ink-muted">
        Need to make a claim? Email{" "}
        <a href="mailto:support@thhliving.com" className="text-gold-ink font-medium hover:text-ink transition-colors">support@thhliving.com</a>
      </p>
    </div>
  );
}

/* ── Returns ── */
function ReturnsTab({ data }: { data: AccountData }) {
  const canDownload = (status: ReturnStatus) =>
    ["APPROVED", "IN_TRANSIT", "RECEIVED", "INSPECTING"].includes(status);
  return (
    <div>
      <TabHead
        eyebrow="Return Center"
        title="Returns & Exchanges"
        action={
          <Link href="/account?tab=orders" className="text-[11px] tracking-[0.2em] uppercase font-medium text-gold-ink border-b border-gold-ink/40 pb-0.5 hover:border-gold-ink transition-colors">
            Start from an order →
          </Link>
        }
      />

      {data.returns.length === 0 ? (
        <div className={`${cardCls} text-center py-14`}>
          <div className="w-14 h-14 rounded-full bg-gold-ink/10 flex items-center justify-center mx-auto mb-6 text-gold-ink">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7v6h6" /><path d="M3 13a9 9 0 1 0 3-7.7L3 8" /></svg>
          </div>
          <p className="font-serif italic text-xl text-ink-muted mb-6">You have no returns.</p>
          <p className="text-[14px] text-ink-muted max-w-sm mx-auto mb-6">
            To return an item, open a delivered order and choose <span className="text-ink font-medium">Return or replace items</span>.
          </p>
          <Link href="/account?tab=orders" className="inline-block bg-ink text-white text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-ink transition-colors">
            View My Orders
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {data.returns.map((r) => {
            const meta = RETURN_STATUS_META[r.status];
            return (
              <div key={r.returnNumber} className={cardCls}>
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                  <div>
                    <Link href={`/account/returns/${r.returnNumber}`} className="text-[16px] font-medium text-ink hover:text-gold-ink transition-colors">
                      {r.returnNumber}
                    </Link>
                    <p className="text-[12px] text-ink-muted mt-1">
                      Order {r.orderNumber} · {RESOLUTION_LABEL[r.resolution]} · {r.itemCount} item{r.itemCount !== 1 ? "s" : ""} · {fmtShort(r.createdAt)}
                    </p>
                  </div>
                  <span className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full border ${RETURN_TONE[meta.tone]}`}>
                    {meta.label}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 border-t border-line-light pt-4">
                  <Link href={`/account/returns/${r.returnNumber}`} className="text-[12px] tracking-[0.16em] uppercase font-medium text-ink hover:text-gold-ink transition-colors">
                    View details →
                  </Link>
                  {r.hasLabel && canDownload(r.status) && r.labelUrl && (
                    <a href={r.labelUrl} target="_blank" rel="noopener noreferrer" className="text-[12px] tracking-[0.16em] uppercase font-medium text-gold-ink hover:text-ink transition-colors">
                      Download label
                    </a>
                  )}
                  {r.trackingNumber && (
                    <a href={trackingUrl(r.trackingNumber)} target="_blank" rel="noopener noreferrer" className="text-[12px] tracking-[0.16em] uppercase font-medium text-ink-muted hover:text-ink transition-colors">
                      Track · {r.trackingNumber}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Reviews ── */
function ReviewsTab({ data }: { data: AccountData }) {
  const router = useRouter();
  const [writing, setWriting] = useState<ReviewableItem | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function onDelete(id: string) {
    setDeleting(id);
    const res = await deleteMyReview(id);
    setDeleting(null);
    if (res.ok) router.refresh();
  }

  return (
    <div>
      <TabHead eyebrow="Feedback" title="Reviews" />

      {/* Products awaiting a review */}
      <h2 className={headingCls}>Awaiting Your Review</h2>
      {data.reviewable.length === 0 ? (
        <div className={`${cardCls} text-center py-10 mb-12`}>
          <p className="text-[15px] text-ink-muted">
            You&apos;re all caught up, no purchased products are waiting for a review.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12">
          {data.reviewable.map((item) => (
            <div key={item.productId} className={`${cardCls} flex items-center gap-4`}>
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-ivory-soft">
                <Image src={item.image} alt={item.name} fill className="object-cover" sizes="64px" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium text-ink truncate">{item.name}</p>
                <p className="text-[12px] text-ink-muted mt-0.5">Order {item.orderNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setWriting(item)}
                className="shrink-0 bg-ink text-ivory text-[10.5px] tracking-[0.18em] uppercase font-semibold px-4 py-2.5 rounded-lg hover:bg-gold-ink transition-colors"
              >
                Review
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Reviews the user has written */}
      <h2 className={headingCls}>Your Reviews</h2>
      {data.myReviews.length === 0 ? (
        <div className={`${cardCls} text-center py-10`}>
          <p className="text-[15px] text-ink-muted">You haven&apos;t written any reviews yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {data.myReviews.map((r) => (
            <div key={r.id} className={cardCls}>
              <div className="flex items-start gap-4">
                {r.productImage && (
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-ivory-soft">
                    <Image src={r.productImage} alt={r.productName} fill className="object-cover" sizes="64px" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    {r.slug ? (
                      <Link href={`/products/${r.slug}`} className="text-[15px] font-medium text-ink hover:text-gold-ink transition-colors truncate">
                        {r.productName}
                      </Link>
                    ) : (
                      <p className="text-[15px] font-medium text-ink truncate">{r.productName}</p>
                    )}
                    {r.status === "HIDDEN" && (
                      <span className="shrink-0 text-[10px] tracking-widest uppercase font-semibold px-2 py-0.5 rounded-full border text-ink-muted bg-ivory-soft border-line-light">
                        Hidden
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 mb-2">
                    <Stars rating={r.rating} size={14} />
                  </div>
                  {r.title && <p className="text-[14px] font-semibold text-ink mb-1">{r.title}</p>}
                  <p className="text-[13.5px] text-ink-muted leading-[1.7] whitespace-pre-line">{r.body}</p>
                  {r.images.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {r.images.map((url) => (
                        <span key={url} className="relative h-14 w-14 overflow-hidden rounded-lg border border-line-light">
                          <Image src={url} alt="" fill className="object-cover" sizes="56px" />
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-4 flex items-center gap-4 border-t border-line-light pt-3">
                    <button
                      type="button"
                      onClick={() => onDelete(r.id)}
                      disabled={deleting === r.id}
                      className="text-[12px] tracking-[0.16em] uppercase font-medium text-ink-muted hover:text-red-600 transition-colors disabled:opacity-50"
                    >
                      {deleting === r.id ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {writing && (
        <ReviewModal title="Write a Review" onClose={() => setWriting(null)}>
          <ReviewForm
            productId={writing.productId}
            productName={writing.name}
            productImage={writing.image}
            onDone={() => setTimeout(() => { setWriting(null); router.refresh(); }, 1400)}
          />
        </ReviewModal>
      )}
    </div>
  );
}

/* ── Profile ── */
function ProfileTab({ data }: { data: AccountData }) {
  const [state, formAction, pending] = useActionState(updateProfile, undefined);
  const inputCls =
    "w-full rounded-lg border border-line-light bg-white px-4 py-3 text-[14px] text-ink outline-none focus:border-gold-ink transition-colors";
  const labelCls = "block text-[12px] tracking-[0.14em] uppercase font-semibold text-ink-muted mb-2";

  return (
    <div>
      <TabHead eyebrow="Account" title="My Details" />

      <div className={`${cardCls} max-w-xl mb-6 flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <p className="text-[12px] tracking-[0.14em] uppercase font-semibold text-ink-muted mb-1">Account ID</p>
          <p className="text-[12px] text-ink-dim">Have this ready when contacting support.</p>
        </div>
        <CopyableCode code={customerCode(data.user.id)} />
      </div>

      <form action={formAction} className={`${cardCls} space-y-6 max-w-xl`}>
        <div>
          <label htmlFor="profile-name" className={labelCls}>Full Name</label>
          <input id="profile-name" name="name" type="text" defaultValue={data.user.name} required className={inputCls} />
        </div>

        <div>
          <label htmlFor="profile-email" className={labelCls}>Email</label>
          <input id="profile-email" type="email" value={data.user.email} disabled className={`${inputCls} bg-ivory-soft text-ink-muted cursor-not-allowed`} />
          <p className="mt-1.5 text-[11px] text-ink-dim">Contact support to change your email address.</p>
        </div>

        <div>
          <label htmlFor="profile-phone" className={labelCls}>Phone Number</label>
          <input id="profile-phone" name="phone" type="tel" defaultValue={data.user.phone ?? ""} placeholder="(555) 123-4567" className={inputCls} />
        </div>

        <div>
          <label htmlFor="profile-dob" className={labelCls}>
            Date of Birth <span className="normal-case tracking-normal text-ink-dim">(optional, we'll send a gift on your birthday)</span>
          </label>
          <input
            id="profile-dob"
            name="dateOfBirth"
            type="date"
            defaultValue={data.user.dateOfBirth ?? ""}
            max={new Date().toISOString().slice(0, 10)}
            className={inputCls}
          />
        </div>

        <div className="pt-2 border-t border-line-light">
          <p className={labelCls}>Default Shipping Address</p>

          <div className="space-y-4 mt-3">
            <div>
              <label htmlFor="profile-line1" className="sr-only">Street Address</label>
              <input id="profile-line1" name="line1" type="text" defaultValue={data.user.address?.line1 ?? ""} placeholder="Street address" className={inputCls} />
            </div>
            <div>
              <label htmlFor="profile-line2" className="sr-only">Apt, Suite, etc.</label>
              <input id="profile-line2" name="line2" type="text" defaultValue={data.user.address?.line2 ?? ""} placeholder="Apt, suite, etc. (optional)" className={inputCls} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label htmlFor="profile-city" className="sr-only">City</label>
                <input id="profile-city" name="city" type="text" defaultValue={data.user.address?.city ?? ""} placeholder="City" className={inputCls} />
              </div>
              <div>
                <label htmlFor="profile-state" className="sr-only">State / Province</label>
                <input id="profile-state" name="state" type="text" defaultValue={data.user.address?.state ?? ""} placeholder="State" className={inputCls} />
              </div>
              <div>
                <label htmlFor="profile-postal" className="sr-only">Postal Code</label>
                <input id="profile-postal" name="postalCode" type="text" defaultValue={data.user.address?.postalCode ?? ""} placeholder="Postal code" className={inputCls} />
              </div>
            </div>
            <div>
              <label htmlFor="profile-country" className="sr-only">Country</label>
              <input id="profile-country" name="country" type="text" defaultValue={data.user.address?.country ?? "United States"} placeholder="Country" className={inputCls} />
            </div>
          </div>
        </div>

        {state?.error && <p className="text-[13px] text-red-600">{state.error}</p>}
        {state?.ok && <p className="text-[13px] text-emerald-600">Profile updated.</p>}

        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center bg-ink text-ivory text-[11px] tracking-[0.22em] uppercase font-semibold px-8 py-3.5 rounded-lg hover:bg-gold-ink transition-colors disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save Changes"}
        </button>
      </form>
    </div>
  );
}

function WRow({ label, value, accent, muted }: { label: string; value: string; accent?: boolean; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-[12px] tracking-[0.12em] uppercase text-ink-muted">{label}</dt>
      <dd className={`text-[14px] font-medium ${accent ? "text-gold-ink" : muted ? "text-ink-dim line-through" : "text-ink"}`}>{value}</dd>
    </div>
  );
}
