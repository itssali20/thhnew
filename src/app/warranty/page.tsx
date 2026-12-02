import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import WarrantyForm from "@/components/warranty/WarrantyForm";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Logo from "@/components/ui/Logo";
import { getDefaultWarrantyTerm } from "@/lib/warranty-terms";

export const metadata: Metadata = {
  title: "Warranty Registration, THH Living",
  description: "Register your THH Living product warranty for coverage and priority support.",
};

function ShieldStarIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m12 7 1.2 2.5L16 9.9l-2 1.9.5 2.7L12 13.2 9.5 14.5l.5-2.7-2-1.9 2.8-.4L12 7z" />
    </svg>
  );
}

function BoltIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5z" />
    </svg>
  );
}

function BadgeCheckIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2 14.4 4.3 17.6 4 18.9 7l3 1.3-1.5 3 1.5 3-3 1.3L17.6 20l-3.2-.3L12 22l-2.4-2.3L6.4 20l-1.3-3.1-3-1.3 1.5-3-1.5-3 3-1.3L6.4 4l3.2.3L12 2z" />
      <path d="m8.5 12 2.3 2.3 4.7-4.6" />
    </svg>
  );
}

export default async function WarrantyPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const [session, { order }] = await Promise.all([auth(), searchParams]);
  const [products, user, warranty] = await Promise.all([
    db.product.findMany({
      select: { id: true, name: true, sku: true },
      orderBy: { name: "asc" },
    }),
    session?.user?.id
      ? db.user.findUnique({
          where: { id: session.user.id },
          select: { name: true, email: true, phone: true },
        })
      : Promise.resolve(null),
    getDefaultWarrantyTerm(),
  ]);

  const BADGES = [
    { icon: <ShieldStarIcon />, label: warranty.label, sub: "5 years of coverage" },
    { icon: <BoltIcon />, label: "Priority Service", sub: "Faster support" },
    { icon: <BadgeCheckIcon />, label: "Verified Protection", sub: "On record" },
  ];

  const [firstName, ...rest] = (user?.name ?? "").trim().split(" ");
  const prefill =
    user || order
      ? {
          firstName: firstName || undefined,
          lastName: rest.join(" ") || undefined,
          email: user?.email ?? undefined,
          phone: user?.phone ?? undefined,
          orderNumber: order || undefined,
        }
      : undefined;

  return (
    <main className="min-h-screen bg-ivory text-ink">
      <Header />
      {/* Brand bar */}
      <div className="border-b border-line-light bg-white/60 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-center">
          <Link href="/" className="inline-flex group transition-opacity duration-300 hover:opacity-80" aria-label="THH Living, home">
            <Logo variant="compact" tone="dark" />
          </Link>
        </div>
      </div>

      {/* Hero */}
      <section className="relative px-6 pt-16 lg:pt-20 pb-10 text-center overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-[#efe7d6] to-transparent pointer-events-none" />
        <div className="relative max-w-2xl mx-auto">
          <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-ink mb-5">
            Product Warranty
          </p>
          <h1 className="font-serif text-5xl lg:text-[64px] font-light tracking-tight text-ink leading-[1.05] mb-6">
            Warranty Registration
          </h1>
          <p className="text-ink-muted text-[16px] lg:text-[17px] leading-[1.75] max-w-lg mx-auto">
            Register your product to activate your warranty, receive priority
            support, and stay informed about care and updates.
          </p>
        </div>
      </section>

      {/* Body */}
      <section className="px-6 pb-20">
        <div className="max-w-2xl mx-auto">
          {/* Trust badges */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-10">
            {BADGES.map((b) => (
              <div
                key={b.label}
                className="text-center py-6 px-3 rounded-2xl bg-white border border-line-light shadow-[0_4px_24px_rgba(40,30,15,0.05)]"
              >
                <span className="text-gold-ink inline-flex justify-center mb-3">{b.icon}</span>
                <span className="block text-[12px] sm:text-[13px] tracking-[0.08em] uppercase font-semibold text-ink leading-tight">
                  {b.label}
                </span>
                <span className="hidden sm:block text-[12px] text-ink-dim mt-1">{b.sub}</span>
              </div>
            ))}
          </div>

          {/* Form card */}
          <div className="bg-white border border-line-light rounded-2xl p-7 sm:p-10 shadow-[0_18px_60px_rgba(40,30,15,0.08)]">
            <h2 className="font-serif text-[30px] font-light text-ink mb-1.5">
              Register Your Product
            </h2>
            <p className="text-ink-muted text-[15px] mb-8">
              All fields marked <span className="text-gold-ink font-semibold">*</span> are required.
            </p>
            <WarrantyForm products={products} isLoggedIn={!!session?.user} prefill={prefill} />

            <p className="mt-6 pt-6 border-t border-line-light text-[13px] text-ink-muted leading-relaxed">
              By registering, you agree to the{" "}
              <Link
                href="/warranty/terms"
                className="text-gold-ink font-medium hover:text-ink transition-colors underline underline-offset-2"
              >
                Warranty Registration Program Terms
              </Link>
              . Registration does not extend coverage, see the{" "}
              <Link
                href="/warranty/policy"
                className="text-gold-ink font-medium hover:text-ink transition-colors underline underline-offset-2"
              >
                {warranty.label}
              </Link>{" "}
              for what&apos;s covered.
            </p>
          </div>

          <p className="mt-8 text-center text-[14px] text-ink-muted leading-relaxed">
            Questions? Email us at{" "}
            <a
              href="mailto:support@thhliving.com"
              className="text-gold-ink font-medium hover:text-ink transition-colors"
            >
              support@thhliving.com
            </a>
          </p>
        </div>
      </section>
      <Footer />
    </main>
  );
}
