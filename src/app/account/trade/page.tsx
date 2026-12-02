import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getTradeAccount, getDesignerLeads } from "@/lib/trade";
import { getLoyaltySummary } from "@/lib/loyalty";
import { formatPrice } from "@/lib/utils";
import { TRADE_STATUS_LABEL, TRADE_TYPE_LABEL, TIER_LABEL } from "@/lib/trade-constants";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import TradeProfileForm from "@/components/trade/TradeProfileForm";
import TradeApplyForm from "@/components/trade/TradeApplyForm";

export const metadata: Metadata = { title: "Trade Dashboard, THH Living" };

const statusTone: Record<string, string> = {
  PENDING: "text-amber-700 bg-amber-50 border-amber-200",
  APPROVED: "text-emerald-700 bg-emerald-50 border-emerald-200",
  REJECTED: "text-red-600 bg-red-50 border-red-200",
};

const cardCls =
  "bg-white border border-line-light rounded-2xl p-7 lg:p-8 shadow-[0_4px_32px_rgba(40,30,15,0.06)]";
const headingCls =
  "text-[12px] tracking-[0.3em] uppercase font-semibold text-ink-muted mb-6";

export default async function TradeDashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/account/trade");
  const userId = session.user.id;

  const account = await getTradeAccount(userId);
  if (!account) redirect("/trade");

  const [loyalty, leads, portfolioCount] = await Promise.all([
    getLoyaltySummary(userId),
    account.status === "APPROVED" ? getDesignerLeads(userId) : Promise.resolve([]),
    db.designProject.count({ where: { userId, featured: true } }),
  ]);

  const thhCredit = loyalty?.storeCredit ?? 0;
  const approved = account.status === "APPROVED";

  return (
    <>
      <Header />
      <main className="bg-ivory min-h-screen pt-27.5 lg:pt-30 text-ink">
        <section className="px-6 lg:px-14 py-16 lg:py-20">
          <div className="max-w-[1100px] mx-auto space-y-12">

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-line-light">
              <div>
                <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-ink mb-4">
                  THH Trade
                </p>
                <h1 className="font-serif text-5xl lg:text-[56px] font-light tracking-tight leading-[1.05]">
                  {account.companyName}
                </h1>
                <p className="text-[13px] text-ink-muted mt-3">{TRADE_TYPE_LABEL[account.type]}</p>
              </div>
              <div className="flex items-center gap-4 pb-1">
                <Link href="/account" className="text-[12px] tracking-[0.2em] uppercase font-medium text-ink-muted hover:text-ink border-b border-line-light hover:border-ink pb-0.5 transition-colors">
                  ← Account
                </Link>
                {approved && account.tier && (
                  <span className="text-[11px] tracking-[0.16em] uppercase font-semibold px-3 py-1.5 rounded-full border text-gold-ink bg-gold-ink/10 border-gold-ink/30">
                    {TIER_LABEL[account.tier]}
                  </span>
                )}
                <span className={`text-[11px] tracking-[0.16em] uppercase font-semibold px-3 py-1.5 rounded-full border ${statusTone[account.status]}`}>
                  {TRADE_STATUS_LABEL[account.status]}
                </span>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className={cardCls}>
                <p className={headingCls}>Trade Discount</p>
                <p className="font-serif text-[32px] sm:text-[40px] lg:text-[56px] font-light leading-none text-gold-ink">
                  {approved ? `${account.discountPercent}%` : "N/A"}
                </p>
                <p className="text-[13px] text-ink-muted mt-3">
                  {approved && account.tier
                    ? `${TIER_LABEL[account.tier]}, applied automatically at checkout`
                    : "Set once approved"}
                </p>
              </div>
              <div className={cardCls}>
                <p className={headingCls}>THH Credits</p>
                <p className="font-serif text-[32px] sm:text-[40px] lg:text-[56px] font-light leading-none text-ink">
                  {formatPrice(thhCredit)}
                </p>
                <p className="text-[13px] text-ink-muted mt-3">Available as store credit</p>
              </div>
              <div className={cardCls}>
                <p className={headingCls}>Leads Received</p>
                <p className="font-serif text-[32px] sm:text-[40px] lg:text-[56px] font-light leading-none text-ink">
                  {leads.length}
                </p>
                <p className="text-[13px] text-ink-muted mt-3">From your published designs</p>
              </div>
            </div>

            {!approved ? (
              <div>
                <h2 className={headingCls}>
                  {account.status === "PENDING" ? "Application Under Review" : "Reapply"}
                </h2>
                {account.status === "PENDING" ? (
                  <div className={`${cardCls} text-center py-12`}>
                    <p className="font-serif italic text-xl text-ink-muted">
                      We&apos;re reviewing your application, you&apos;ll hear from us within 1 to 2 business days.
                    </p>
                  </div>
                ) : (
                  <div className="bg-night rounded-2xl p-6 lg:p-8">
                    <TradeApplyForm defaultType={account.type} isReapply />
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Profile editor */}
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-[12px] tracking-[0.3em] uppercase font-semibold text-ink-muted">
                      Designer Profile
                    </h2>
                    {account.isPublic && (
                      <Link
                        href={`/designers/${userId}`}
                        className="text-[12px] tracking-[0.18em] uppercase font-medium text-gold-ink border-b border-gold-ink/40 hover:border-gold-ink pb-0.5 transition-colors"
                      >
                        View Public Profile →
                      </Link>
                    )}
                  </div>
                  <div className={cardCls}>
                    <p className="text-[13px] text-ink-muted mb-6 leading-relaxed">
                      Your public profile shows your studio details and any designs you&apos;ve
                      published to the gallery ({portfolioCount} published).{" "}
                      <Link href="/design/gallery" className="text-gold-ink underline underline-offset-2">
                        Manage your portfolio
                      </Link>{" "}
                      by publishing designs from the gallery.
                    </p>
                    <TradeProfileForm
                      profile={{
                        companyName: account.companyName,
                        website: account.website,
                        phone: account.phone,
                        location: account.location,
                        bio: account.bio,
                        avatarUrl: account.avatarUrl,
                        isPublic: account.isPublic,
                      }}
                    />
                  </div>
                </div>

                {/* Leads */}
                <div>
                  <h2 className={headingCls}>Leads Received</h2>
                  {leads.length === 0 ? (
                    <div className={`${cardCls} text-center py-10`}>
                      <p className="text-[15px] text-ink-muted">
                        No leads yet. Publish designs to the gallery to start receiving client inquiries.
                      </p>
                    </div>
                  ) : (
                    <div className="border border-line-light rounded-2xl overflow-hidden divide-y divide-line-light bg-white">
                      {leads.map((lead) => (
                        <div key={lead.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                          <div>
                            <p className="text-[14px] font-medium text-ink">{lead.leadName ?? "Client inquiry"}</p>
                            <p className="text-[12px] text-ink-muted mt-0.5">
                              {lead.title ?? lead.spaceType ?? "Design"} ·{" "}
                              {lead.updatedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                            </p>
                          </div>
                          <div className="text-right">
                            <a href={`mailto:${lead.leadEmail}`} className="text-[13px] text-gold-ink hover:underline">
                              {lead.leadEmail}
                            </a>
                            {lead.leadPhone && <p className="text-[12px] text-ink-muted">{lead.leadPhone}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
