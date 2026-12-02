import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/actions/auth";
import { AdminSidebarNav, AdminMobileNav } from "@/components/admin/AdminNav";
import NotificationBell from "@/components/admin/NotificationBell";
import { getEmployeeContext } from "@/lib/rbac/permissions";
import { db } from "@/lib/db";
import Logo from "@/components/ui/Logo";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Fresh, per-request check, this is what makes a deactivated/suspended
  // employee (or one who was just force-logged-out) lose admin access
  // immediately, on the very next page load, not just at their next sign-in.
  const ctx = await getEmployeeContext();
  if (!ctx) redirect("/login");
  if (ctx.status && ctx.status !== "ACTIVE") redirect("/login?reason=inactive");

  const allowedModules = ctx.isSuperAdmin ? null : Array.from(ctx.grants.keys());

  const notifications = ctx.employeeId
    ? await db.employeeNotification.findMany({
        where: { employeeId: ctx.employeeId },
        orderBy: { createdAt: "desc" },
        take: 20,
      })
    : [];

  return (
    <div className="admin-shell min-h-screen text-stone-900 flex">
      {/* Sidebar */}
      <aside className="w-65 border-r border-[#e6ded0] bg-[#faf7f0] hidden lg:flex flex-col shrink-0">
        <div className="px-8 pt-8 pb-6 border-b border-[#e6ded0]">
          <Link href="/" className="inline-flex flex-col items-center group transition-opacity duration-300 hover:opacity-80" aria-label="THH Living, home">
            <Logo variant="compact" tone="dark" />
            <span className="mt-1.5 text-[9px] tracking-[0.42em] uppercase font-semibold text-amber-700/80">
              Admin Panel
            </span>
          </Link>
        </div>

        <AdminSidebarNav allowedModules={allowedModules} />

        <div className="px-6 py-5 border-t border-[#e6ded0] space-y-2">
          {ctx.roleName && (
            <p className="text-[11px] text-stone-400 truncate">
              Signed in as <span className="text-stone-600 font-medium">{ctx.roleName}</span>
            </p>
          )}
          <form action={logout}>
            <button
              type="submit"
              className="group inline-flex items-center gap-2 text-[12px] tracking-widest font-semibold text-stone-400 hover:text-stone-800 transition-colors uppercase"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="m16 17 5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="border-b border-[#e6ded0] bg-[#faf7f0]/80 backdrop-blur-md px-6 lg:px-10 h-16 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.15)]" />
            <span className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700">
              THH Living, Admin
            </span>
          </div>
          <div className="flex items-center gap-4">
            <NotificationBell
              notifications={notifications.map((n) => ({
                id: n.id,
                title: n.title,
                body: n.body,
                link: n.link,
                read: n.read,
                priority: n.priority,
                createdAt: n.createdAt.toISOString(),
              }))}
            />
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-semibold text-stone-500 hover:text-amber-700 transition-colors"
            >
              View Store
              <span aria-hidden>→</span>
            </Link>
          </div>
        </header>

        <AdminMobileNav allowedModules={allowedModules} />

        <div className="p-6 lg:p-10 flex-1">{children}</div>
      </div>
    </div>
  );
}
