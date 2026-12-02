"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { Module } from "@prisma/client";
import { getUnreadConversationCount } from "@/actions/support";
import {
  RevenueIcon,
  OrdersIcon,
  ReturnsIcon,
  ProductsIcon,
  PromoIcon,
  LoyaltyIcon,
  WarrantyIcon,
  CustomersIcon,
  SubmissionsIcon,
  BannerIcon,
  DesignIcon,
  AnalyticsIcon,
  TradeIcon,
  ReviewsIcon,
} from "@/components/admin/icons";

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  group: string;
  /** The module this page is gated by, hidden entirely for roles without VIEW here. */
  module: Module;
};

const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: <RevenueIcon width={18} height={18} />, group: "Overview", module: "DASHBOARD" },
  { href: "/admin/sales", label: "Monthly Sales", icon: <AnalyticsIcon width={18} height={18} />, group: "Overview", module: "REPORTS" },
  { href: "/admin/orders", label: "Orders", icon: <OrdersIcon width={18} height={18} />, group: "Commerce", module: "ORDERS" },
  { href: "/admin/returns", label: "Returns", icon: <ReturnsIcon width={18} height={18} />, group: "Commerce", module: "RETURNS" },
  { href: "/admin/products", label: "Products", icon: <ProductsIcon width={18} height={18} />, group: "Commerce", module: "PRODUCTS" },
  { href: "/admin/banner", label: "Homepage Banner", icon: <BannerIcon width={18} height={18} />, group: "Commerce", module: "WEBSITE_SETTINGS" },
  { href: "/admin/shipping-message", label: "Shipping Message", icon: <TradeIcon width={18} height={18} />, group: "Commerce", module: "SHIPPING_SETTINGS" },
  { href: "/admin/categories", label: "Categories", icon: <ProductsIcon width={18} height={18} />, group: "Catalog", module: "CATEGORIES" },
  { href: "/admin/spaces", label: "Shop by Space", icon: <ProductsIcon width={18} height={18} />, group: "Catalog", module: "CATEGORIES" },
  { href: "/admin/collections", label: "Collections", icon: <PromoIcon width={18} height={18} />, group: "Catalog", module: "COLLECTIONS" },
  { href: "/admin/styles", label: "Styles", icon: <ReviewsIcon width={18} height={18} />, group: "Catalog", module: "CATEGORIES" },
  { href: "/admin/filters", label: "Product Filters", icon: <ProductsIcon width={18} height={18} />, group: "Catalog", module: "PRODUCTS" },
  { href: "/admin/coupons", label: "Coupons", icon: <PromoIcon width={18} height={18} />, group: "Marketing", module: "DISCOUNTS" },
  { href: "/admin/loyalty", label: "Loyalty", icon: <LoyaltyIcon width={18} height={18} />, group: "Marketing", module: "MEMBERSHIPS" },
  { href: "/admin/promotions", label: "THH Thursday", icon: <PromoIcon width={18} height={18} />, group: "Marketing", module: "MARKETING" },
  { href: "/admin/email", label: "Email Customers", icon: <SubmissionsIcon width={18} height={18} />, group: "Marketing", module: "MARKETING" },
  { href: "/admin/warranty", label: "Warranty", icon: <WarrantyIcon width={18} height={18} />, group: "Commerce", module: "WARRANTIES" },
  { href: "/admin/warranty-terms", label: "Warranty Terms", icon: <WarrantyIcon width={18} height={18} />, group: "Commerce", module: "WARRANTIES" },
  { href: "/admin/reviews", label: "Reviews", icon: <ReviewsIcon width={18} height={18} />, group: "Commerce", module: "PRODUCTS" },
  { href: "/admin/designs", label: "Designs & Leads", icon: <DesignIcon width={18} height={18} />, group: "Design Platform", module: "CONSULTATIONS" },
  { href: "/admin/trade", label: "Trade & Designers", icon: <TradeIcon width={18} height={18} />, group: "Design Platform", module: "TRADE_PROGRAM" },
  { href: "/admin/analytics", label: "Analytics", icon: <AnalyticsIcon width={18} height={18} />, group: "Design Platform", module: "REPORTS" },
  { href: "/admin/customers", label: "Customers", icon: <CustomersIcon width={18} height={18} />, group: "People", module: "CUSTOMERS" },
  { href: "/admin/support", label: "Live Support", icon: <SubmissionsIcon width={18} height={18} />, group: "People", module: "LIVE_CHAT" },
  { href: "/admin/submissions", label: "Submissions", icon: <SubmissionsIcon width={18} height={18} />, group: "People", module: "CONSULTATIONS" },
  { href: "/admin/employees", label: "Employees", icon: <CustomersIcon width={18} height={18} />, group: "Administration", module: "EMPLOYEES" },
  { href: "/admin/roles", label: "Roles & Permissions", icon: <WarrantyIcon width={18} height={18} />, group: "Administration", module: "ROLES_PERMISSIONS" },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: <AnalyticsIcon width={18} height={18} />, group: "Administration", module: "AUDIT_LOGS" },
];

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** `null` allowedModules = unrestricted (Super Admin / legacy bootstrap admin). */
type NavProps = { allowedModules: Module[] | null };

function visibleNav(allowedModules: Module[] | null): NavItem[] {
  if (allowedModules === null) return NAV;
  const allowed = new Set(allowedModules);
  return NAV.filter((item) => allowed.has(item.module));
}

/** Polls the unread Live Chat count for the sidebar/mobile-nav badge, this is the nav's slice of the same polling-based real-time layer used in the Support console. */
function useUnreadChatCount(enabled: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    async function poll() {
      const n = await getUnreadConversationCount();
      if (active) setCount(n);
    }
    poll();
    const iv = setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(iv);
    };
  }, [enabled]);
  return count;
}

function ChatBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-auto shrink-0 text-[10px] font-bold text-white bg-red-600 rounded-full min-w-4.5 h-4.5 px-1 flex items-center justify-center animate-pulse">
      {count > 99 ? "99+" : count}
    </span>
  );
}

/** Grouped, active-aware sidebar navigation for the admin panel, filtered to the signed-in employee's permitted modules. */
export function AdminSidebarNav({ allowedModules }: NavProps) {
  const pathname = usePathname();
  const items = visibleNav(allowedModules);
  const unreadChats = useUnreadChatCount(items.some((i) => i.href === "/admin/support"));
  const groups = items.reduce<Record<string, NavItem[]>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});

  return (
    <nav className="flex flex-col gap-6 px-4 pt-6 flex-1 overflow-y-auto">
      {Object.entries(groups).map(([group, groupItems]) => (
        <div key={group}>
          <p className="px-4 mb-2 text-[10px] tracking-[0.22em] uppercase font-semibold text-stone-400">
            {group}
          </p>
          <div className="flex flex-col gap-0.5">
            {groupItems.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex items-center gap-3 text-[13.5px] font-medium px-4 py-2.5 rounded-lg transition-all ${
                    active
                      ? "bg-amber-100/70 text-stone-900"
                      : "text-stone-500 hover:text-stone-900 hover:bg-amber-50/60"
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-amber-700" />
                  )}
                  <span
                    className={`transition-colors ${
                      active ? "text-amber-700" : "text-stone-400 group-hover:text-amber-700"
                    }`}
                  >
                    {item.icon}
                  </span>
                  {item.label}
                  {item.href === "/admin/support" && <ChatBadge count={unreadChats} />}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

/** Horizontal scrollable nav for mobile, also active-aware and permission-filtered. */
export function AdminMobileNav({ allowedModules }: NavProps) {
  const pathname = usePathname();
  const items = visibleNav(allowedModules);
  const unreadChats = useUnreadChatCount(items.some((i) => i.href === "/admin/support"));
  return (
    <nav className="lg:hidden flex gap-2 overflow-x-auto border-b border-[#e6ded0] bg-[#faf7f0] px-4 py-3">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2 text-[11px] tracking-[0.1em] uppercase font-semibold whitespace-nowrap px-3 py-1.5 rounded-full transition-colors ${
              active
                ? "bg-amber-700 text-white"
                : "text-stone-500 hover:text-stone-900 bg-white border border-[#e6ded0]"
            }`}
          >
            {item.label}
            {item.href === "/admin/support" && unreadChats > 0 && (
              <span className="text-[9px] font-bold text-white bg-red-600 rounded-full min-w-4.5 h-4.5 px-1 flex items-center justify-center">
                {unreadChats > 99 ? "99+" : unreadChats}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
