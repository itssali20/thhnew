import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { GALLERY_CATEGORIES } from "@/lib/design/constants";
import { getLikedSet } from "@/actions/design";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { LikeButton, ShareRow } from "@/components/design/DesignEngagement";

export const metadata: Metadata = {
  title: "Design Gallery, THH Living",
  description: "Real outdoor living and lighting projects designed with THH Living.",
};

interface Props {
  searchParams: Promise<{ category?: string }>;
}

export default async function DesignGalleryPage({ searchParams }: Props) {
  const { category } = await searchParams;
  const active = GALLERY_CATEGORIES.find((c) => c === category) ?? null;

  const projects = await db.designProject.findMany({
    where: {
      featured: true,
      galleryCategory: active ? active : { not: null },
    },
    orderBy: [{ likes: "desc" }, { createdAt: "desc" }],
    include: { photos: { take: 1 } },
    take: 60,
  });

  const likedSet = await getLikedSet(projects.map((p) => p.id));

  return (
    <>
      <Header />
      <main className="bg-night text-warm-white min-h-screen pt-27.5 lg:pt-30">
        {/* Hero */}
        <section className="px-6 lg:px-12 pt-12 lg:pt-16 pb-10 text-center">
          <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-4">
            Design Gallery
          </p>
          <h1 className="font-serif text-4xl lg:text-6xl font-light tracking-tight">
            Real Projects, Reimagined
          </h1>
          <p className="mt-5 text-[15px] font-light text-warm-muted max-w-2xl mx-auto leading-[1.8]">
            Explore outdoor spaces transformed with THH Living lighting, fans, and smart
            home products, then design your own.
          </p>
          <Link
            href="/design/new"
            className="mt-7 inline-flex items-center gap-2 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-8 py-4 hover:bg-gold-soft transition-colors duration-300"
          >
            Start My Design
          </Link>
        </section>

        {/* Category filter */}
        <section className="px-6 lg:px-12">
          <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-center gap-2.5 border-y border-hairline py-5">
            <FilterChip label="All" href="/design/gallery" active={!active} />
            {GALLERY_CATEGORIES.map((c) => (
              <FilterChip
                key={c}
                label={c}
                href={`/design/gallery?category=${encodeURIComponent(c)}`}
                active={active === c}
              />
            ))}
          </div>
        </section>

        {/* Grid */}
        <section className="px-6 lg:px-12 py-12 lg:py-16">
          <div className="max-w-[1400px] mx-auto">
            {projects.length === 0 ? (
              <div className="border border-hairline bg-night-soft py-20 text-center">
                <p className="font-serif italic text-xl text-warm-muted mb-6">
                  No published projects in this category yet.
                </p>
                <Link
                  href="/design/new"
                  className="inline-block bg-gold-soft text-night text-[11px] tracking-[0.24em] uppercase font-medium px-8 py-4 hover:bg-warm-white transition-colors"
                >
                  Be the first, design your space
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
                {projects.map((p) => {
                  const photo = p.photos[0]?.url;
                  const heading = p.title ?? `${p.spaceType ?? "Outdoor"} Design`;
                  return (
                    <div key={p.id} className="group flex flex-col overflow-hidden border border-hairline bg-night-soft transition-colors hover:border-gold-soft/40">
                      <Link href={`/design/${p.id}`} className="relative block aspect-[4/3] overflow-hidden bg-night-card">
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={photo}
                            alt={heading}
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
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
                          <h2 className="font-serif text-xl font-light text-warm-white group-hover:text-gold-soft transition-colors">
                            {heading}
                          </h2>
                        </Link>
                        <p className="mt-1 text-[12px] font-light text-warm-dim">
                          {[p.style, p.projectSize].filter(Boolean).join(" · ") || "THH Living design"}
                        </p>
                        <div className="mt-auto flex items-center justify-between pt-5">
                          <LikeButton
                            projectId={p.id}
                            initialLikes={p.likes}
                            initiallyLiked={!!likedSet[p.id]}
                          />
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

function FilterChip({ label, href, active }: { label: string; href: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`text-[11px] tracking-[0.16em] uppercase font-light px-4 py-2 rounded-full border transition-colors ${
        active
          ? "border-gold-soft bg-gold-soft text-night"
          : "border-hairline text-warm-muted hover:border-warm-dim hover:text-warm-white"
      }`}
    >
      {label}
    </Link>
  );
}
