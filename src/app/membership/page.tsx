import type { Metadata } from "next";
import Link from "next/link";
import type { VipTier } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import {
  TIER_ORDER,
  TIER_META,
  REDEMPTION_OPTIONS,
} from "@/lib/loyalty-constants";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Reveal from "@/components/ui/Reveal";
import VipBadge from "@/components/loyalty/VipBadge";

export const metadata: Metadata = {
  title: "The THH Living Membership, Private Client Program",
  description:
    "An invitation into the THH Living private client experience. Rising rewards, early access, VIP releases and concierge service across four membership tiers.",
};

const ACCENT: Record<VipTier, string> = {
  MEMBER: "#c9c9c4",
  PREFERRED: "#d9b25e",
  ELITE: "#e6c66e",
  BLACK_ELITE: "#cbaa72",
};

/** Comparison matrix, which privileges unlock at which tier. */
const FEATURES: { label: string; from: VipTier; note?: Partial<Record<VipTier, string>> }[] = [
  {
    label: "Points earned per $1",
    from: "MEMBER",
    note: { MEMBER: "1×", PREFERRED: "1.25×", ELITE: "1.5×", BLACK_ELITE: "2×" },
  },
  { label: "Standard rewards & store credit", from: "MEMBER" },
  { label: "Access to public collections", from: "MEMBER" },
  { label: "Early access to selected launches", from: "PREFERRED" },
  { label: "Exclusive member-only offers", from: "PREFERRED" },
  { label: "Priority access to limited collections", from: "ELITE" },
  { label: "VIP product releases", from: "ELITE" },
  { label: "Exclusive events & promotions", from: "ELITE" },
  { label: "Access to Black Elite-only products", from: "BLACK_ELITE" },
  { label: "First access to every new collection", from: "BLACK_ELITE" },
  { label: "Invitation-only promotions", from: "BLACK_ELITE" },
  { label: "Concierge-level client experience", from: "BLACK_ELITE" },
];

function rank(t: VipTier) {
  return TIER_ORDER.indexOf(t);
}

export default async function MembershipPage() {
  const session = await auth();
  let currentTier: VipTier | null = null;
  if (session?.user?.id) {
    const account = await db.loyaltyAccount.findUnique({
      where: { userId: session.user.id },
      select: { tier: true },
    });
    currentTier = account?.tier ?? "MEMBER";
  }

  return (
    <>
      <Header />
      <main className="bg-night text-warm-white">
        {/* Hero */}
        <section className="relative overflow-hidden pt-36 lg:pt-44 pb-20 lg:pb-28 px-6 lg:px-12">
          <div
            className="absolute inset-0 opacity-60"
            style={{
              background:
                "radial-gradient(ellipse at 50% 0%, rgba(184,147,90,0.16), transparent 60%)",
            }}
          />
          <div className="relative max-w-[1100px] mx-auto text-center">
            <Reveal variant="fade-up">
              <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-soft mb-6">
                The THH Living Membership Program
              </p>
              <h1 className="font-serif text-[clamp(2.6rem,6vw,5rem)] font-light leading-[1.04] tracking-tight">
                A private client relationship,
                <br className="hidden sm:block" /> not a loyalty card.
              </h1>
              <p className="mt-7 prose-lead max-w-2xl mx-auto">
                Membership is our way of recognizing the clients who shape their spaces with
                us, with rising rewards, earlier access, and privileges reserved for the few.
              </p>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href={session?.user ? "/account" : "/register"}
                  className="bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-4 hover:bg-gold-soft transition-colors duration-300"
                >
                  Start Your Membership Journey
                </Link>
                {currentTier && (
                  <span className="inline-flex items-center gap-3 text-[12px] tracking-[0.18em] uppercase text-warm-muted">
                    Your status
                    <VipBadge tier={currentTier} size="sm" />
                  </span>
                )}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Tier cards */}
        <section className="px-6 lg:px-12 pb-20 max-w-[1400px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {TIER_ORDER.map((tier) => {
              const meta = TIER_META[tier];
              const isCurrent = currentTier === tier;
              return (
                <div
                  key={tier}
                  className="relative flex flex-col bg-night-card border p-8 transition-colors"
                  style={{ borderColor: isCurrent ? ACCENT[tier] : "#2c2010" }}
                >
                  {isCurrent && (
                    <span className="absolute -top-3 left-8 text-[9px] tracking-[0.24em] uppercase font-semibold text-night bg-gold-soft px-3 py-1">
                      Your Tier
                    </span>
                  )}
                  <VipBadge tier={tier} size="md" className="self-start mb-6" />
                  <h2 className="font-serif text-3xl font-light mb-1">{meta.label}</h2>
                  <p className="text-[11px] tracking-[0.18em] uppercase text-gold-soft mb-4">
                    {meta.requirement}
                  </p>
                  <p className="text-[13px] font-light text-warm-muted leading-[1.7] mb-6">
                    {meta.description}
                  </p>
                  <div className="mb-6">
                    <span className="font-serif text-4xl font-light" style={{ color: ACCENT[tier] }}>
                      {meta.earnRate}×
                    </span>
                    <span className="text-[12px] text-warm-dim ml-2">points / $1</span>
                  </div>
                  <ul className="space-y-3 mt-auto">
                    {meta.perks.map((perk) => (
                      <li key={perk} className="flex gap-2.5 text-[12.5px] font-light text-warm-white leading-snug">
                        <span className="shrink-0 mt-0.5" style={{ color: ACCENT[tier] }}>✦</span>
                        {perk}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* Comparison table */}
        <section className="px-6 lg:px-12 pb-24 max-w-[1400px] mx-auto">
          <div className="text-center mb-12">
            <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-4">
              A closer comparison
            </p>
            <h2 className="font-serif text-3xl lg:text-5xl font-light tracking-tight">
              Every privilege, side by side
            </h2>
          </div>

          <div className="overflow-x-auto border border-hairline">
            <table className="w-full min-w-[760px] text-left border-collapse">
              <thead>
                <tr className="bg-night-soft">
                  <th className="px-6 py-6 text-[11px] tracking-[0.18em] uppercase font-semibold text-warm-muted">
                    Privilege
                  </th>
                  {TIER_ORDER.map((tier) => (
                    <th key={tier} className="px-5 py-6 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <VipBadge tier={tier} size="sm" showMetal={false} />
                        <span className="text-[10px] tracking-[0.12em] uppercase text-warm-dim">
                          {TIER_META[tier].requirement.replace(" lifetime spend", "")}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEATURES.map((feature, i) => (
                  <tr key={feature.label} className={i % 2 ? "bg-night-soft/40" : ""}>
                    <td className="px-6 py-4 text-[13px] font-light text-warm-white">
                      {feature.label}
                    </td>
                    {TIER_ORDER.map((tier) => {
                      const included = rank(tier) >= rank(feature.from);
                      const note = feature.note?.[tier];
                      return (
                        <td key={tier} className="px-5 py-4 text-center">
                          {note ? (
                            <span
                              className="text-[13px] font-medium"
                              style={{ color: included ? ACCENT[tier] : "#8f7e66" }}
                            >
                              {note}
                            </span>
                          ) : included ? (
                            <span style={{ color: ACCENT[tier] }} aria-label="Included">✦</span>
                          ) : (
                            <span className="text-warm-dim/40" aria-label="Not included">×</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Rewards */}
        <section className="px-6 lg:px-12 pb-24 max-w-[1100px] mx-auto">
          <div className="border border-hairline bg-night-soft p-10 lg:p-14 text-center">
            <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-4">
              Rewards that never expire
            </p>
            <h2 className="font-serif text-3xl lg:text-4xl font-light tracking-tight mb-4">
              Points become store credit
            </h2>
            <p className="prose-body max-w-xl mx-auto mb-10">
              Every point you earn is yours to keep, points never expire and keep
              accruing at every tier, including Black Elite.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {REDEMPTION_OPTIONS.map((o) => (
                <div key={o.points} className="border border-hairline p-7">
                  <p className="font-serif text-4xl font-light text-warm-white">
                    {o.points.toLocaleString()}
                  </p>
                  <p className="text-[11px] tracking-[0.16em] uppercase text-warm-dim mt-1 mb-4">
                    Points
                  </p>
                  <p className="text-[15px] text-gold-soft font-medium">
                    {formatPrice(o.credit)} store credit
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="px-6 lg:px-12 pb-28 text-center">
          <Reveal variant="fade-up">
            <h2 className="font-serif text-4xl lg:text-6xl font-light tracking-tight mb-7 max-w-3xl mx-auto leading-[1.08]">
              Begin where every client begins, and rise.
            </h2>
            <Link
              href={session?.user ? "/account" : "/register"}
              className="inline-flex items-center gap-3 bg-gold-soft text-night text-[11px] tracking-[0.24em] uppercase font-medium px-12 py-5 hover:bg-gold-bright transition-colors duration-300"
            >
              Start Your Membership Journey
              <span aria-hidden>→</span>
            </Link>
            <p className="mt-8 text-[12px] text-warm-muted">
              Review the{" "}
              <Link
                href="/membership/terms"
                className="text-gold-soft hover:text-warm-white transition-colors underline underline-offset-2"
              >
                Membership &amp; Rewards Program Terms
              </Link>
              .
            </p>
          </Reveal>
        </section>
      </main>
      <Footer />
    </>
  );
}
