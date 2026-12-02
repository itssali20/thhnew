import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import type { BudgetTier } from "@/lib/design/budget";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export const metadata: Metadata = { title: "My Designs, THH Living" };

function tierTotal(tiers: BudgetTier[] | null, key: string | null): number {
  if (!tiers) return 0;
  return (tiers.find((t) => t.key === key) ?? tiers.find((t) => t.key === "better"))?.total ?? 0;
}

export default async function MyDesignsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/account/designs");

  const projects = await db.designProject.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    include: { photos: { take: 1 } },
  });

  return (
    <>
      <Header />
      <main className="bg-ivory min-h-screen text-ink pt-27.5 lg:pt-30">
        <section className="max-w-[1100px] mx-auto px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-ink mb-3">
                Saved
              </p>
              <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight">My Designs</h1>
            </div>
            <Link
              href="/design/new"
              className="bg-ink text-white text-[11px] tracking-[0.2em] uppercase font-medium px-8 py-4 hover:bg-gold-ink transition-colors"
            >
              + New Design
            </Link>
          </div>

          {projects.length === 0 ? (
            <div className="bg-white border border-line-light rounded-2xl p-12 text-center">
              <p className="font-serif italic text-xl text-ink-muted mb-6">No saved designs yet.</p>
              <Link
                href="/design/new"
                className="inline-block bg-ink text-white text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-4 hover:bg-gold-ink transition-colors"
              >
                Design My Space
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((p) => {
                const tiers = p.budgetTiers as unknown as BudgetTier[] | null;
                const total = tierTotal(tiers, p.selectedTier);
                const photo = p.photos[0]?.url;
                return (
                  <Link
                    key={p.id}
                    href={`/design/${p.id}`}
                    className="group bg-white border border-line-light rounded-2xl overflow-hidden shadow-[0_4px_32px_rgba(40,30,15,0.06)] hover:shadow-[0_8px_40px_rgba(40,30,15,0.12)] transition-shadow"
                  >
                    <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photo} alt={p.spaceType ?? "design"} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-ink-muted text-[13px]">No photo</div>
                      )}
                      <span className="absolute top-3 left-3 text-[10px] tracking-widest uppercase font-semibold text-white bg-ink/70 px-2.5 py-1 rounded-full">
                        {p.status}
                      </span>
                    </div>
                    <div className="p-5">
                      <p className="text-[15px] font-medium text-ink">{p.spaceType ?? "Outdoor Space"}</p>
                      <p className="text-[12px] text-ink-muted mt-1">
                        {[p.style, p.projectSize].filter(Boolean).join(" · ")}
                      </p>
                      <p className="font-serif text-2xl font-light text-gold-ink mt-3">{formatPrice(total)}</p>
                      <p className="text-[11px] text-ink-muted mt-1">
                        {p.updatedAt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
