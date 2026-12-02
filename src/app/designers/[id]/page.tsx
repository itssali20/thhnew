import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDesignerProfile } from "@/lib/trade";
import { getLikedSet } from "@/actions/design";
import { TRADE_TYPE_LABEL } from "@/lib/trade-constants";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { LikeButton, ShareRow } from "@/components/design/DesignEngagement";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const profile = await getDesignerProfile(id);
  if (!profile) return { title: "Designer, THH Living" };
  return {
    title: `${profile.account.companyName}, THH Living Designer`,
    description: profile.account.bio ?? undefined,
  };
}

export default async function DesignerProfilePage({ params }: Props) {
  const { id } = await params;
  const profile = await getDesignerProfile(id);
  if (!profile) notFound();

  const { account, portfolio, totalLikes } = profile;
  const likedSet = await getLikedSet(portfolio.map((p) => p.id));

  return (
    <>
      <Header />
      <main className="bg-night text-warm-white min-h-screen pt-27.5 lg:pt-30">
        <section className="max-w-[1200px] mx-auto px-6 lg:px-12 py-12 lg:py-16">
          <Link href="/designers" className="text-[11px] tracking-[0.2em] uppercase font-light text-warm-dim hover:text-warm-white transition-colors">
            ← Designer Community
          </Link>

          {/* Profile header */}
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-6 pb-10 border-b border-hairline">
            {account.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={account.avatarUrl} alt={account.companyName} className="h-20 w-20 rounded-full object-cover border border-hairline" />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gold-soft/15 text-gold-soft font-serif text-3xl">
                {account.companyName.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-[11px] tracking-[0.24em] uppercase font-semibold text-gold-soft mb-2">
                {TRADE_TYPE_LABEL[account.type]}
              </p>
              <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight">
                {account.companyName}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] font-light text-warm-muted">
                {account.location && <span>{account.location}</span>}
                {account.website && (
                  <a href={account.website} target="_blank" rel="noopener noreferrer" className="text-gold-soft hover:text-warm-white transition-colors">
                    Website ↗
                  </a>
                )}
                <span>{portfolio.length} project{portfolio.length === 1 ? "" : "s"}</span>
                <span>♥ {totalLikes}</span>
              </div>
            </div>
          </div>

          {account.bio && (
            <p className="mt-8 max-w-3xl text-[15px] font-light text-warm-muted leading-[1.9]">
              {account.bio}
            </p>
          )}

          {/* Portfolio */}
          <div className="mt-12">
            <h2 className="text-[12px] tracking-[0.28em] uppercase font-semibold text-warm-white mb-6">
              Portfolio
            </h2>
            {portfolio.length === 0 ? (
              <p className="text-[14px] font-light text-warm-dim">No published projects yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
                {portfolio.map((p) => {
                  const heading = p.title ?? `${p.spaceType ?? "Outdoor"} Design`;
                  const photo = p.photos[0]?.url;
                  return (
                    <div key={p.id} className="group flex flex-col overflow-hidden border border-hairline bg-night-soft transition-colors hover:border-gold-soft/40">
                      <Link href={`/design/${p.id}`} className="relative block aspect-[4/3] overflow-hidden bg-night-card">
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={photo} alt={heading} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                        ) : (
                          <div className="h-full w-full bg-gradient-to-br from-night-card to-night" />
                        )}
                        {p.galleryCategory && (
                          <span className="absolute top-3 left-3 text-[10px] tracking-[0.16em] uppercase font-semibold text-night bg-warm-white/90 px-2.5 py-1">
                            {p.galleryCategory}
                          </span>
                        )}
                      </Link>
                      <div className="flex flex-1 flex-col p-5">
                        <Link href={`/design/${p.id}`}>
                          <h3 className="font-serif text-xl font-light text-warm-white group-hover:text-gold-soft transition-colors">
                            {heading}
                          </h3>
                        </Link>
                        <p className="mt-1 text-[12px] font-light text-warm-dim">
                          {[p.style, p.projectSize].filter(Boolean).join(" · ") || "THH Living design"}
                        </p>
                        <div className="mt-auto flex items-center justify-between pt-5">
                          <LikeButton projectId={p.id} initialLikes={p.likes} initiallyLiked={!!likedSet[p.id]} />
                          <ShareRow path={`/design/${p.id}`} title={heading} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
