import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import type { SpaceAnalysis } from "@/lib/design/analyzer";
import type { BudgetTier } from "@/lib/design/budget";
import { getLikedSet } from "@/actions/design";
import { DESIGN_DIRECTIONS } from "@/lib/design/constants";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AddTierToCart from "@/components/design/AddTierToCart";
import DesignVisualizer from "@/components/design/DesignVisualizer";
import { LikeButton, ShareRow } from "@/components/design/DesignEngagement";

export const metadata: Metadata = { title: "Design, THH Living" };

// Photo relighting (gpt-image-1) can take 15 to 40s, allow the action room to run.
export const maxDuration = 60;

interface Props {
  params: Promise<{ id: string }>;
}

export default async function DesignDetailPage({ params }: Props) {
  const { id } = await params;
  const project = await db.designProject.findUnique({
    where: { id },
    include: { photos: true },
  });
  if (!project) notFound();

  const likedSet = await getLikedSet([project.id]);
  const heading = project.title ?? `${project.spaceType ?? "Outdoor Space"} Design`;
  const analysis = project.analysis as unknown as SpaceAnalysis | null;
  const tiers = (project.budgetTiers as unknown as BudgetTier[] | null) ?? [];
  const selected =
    tiers.find((t) => t.key === project.selectedTier) ??
    tiers.find((t) => t.key === "better") ??
    tiers[0];

  return (
    <>
      <Header />
      <main className="bg-night text-warm-white min-h-screen pt-27.5 lg:pt-30">
        <section className="max-w-[1000px] mx-auto px-6 lg:px-8 py-12 lg:py-16">
          <Link href="/account/designs" className="text-[11px] tracking-[0.2em] uppercase font-light text-warm-dim hover:text-warm-white transition-colors">
            ← My Designs
          </Link>

          <div className="mt-6 mb-12">
            <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-3">
              {project.style ?? "Design"} · {project.projectSize ?? ""}
            </p>
            <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight">
              {project.spaceType ?? "Outdoor Space"} Design
            </h1>
            {analysis?.summary && (
              <p className="mt-5 text-[15px] font-light text-warm-muted max-w-2xl leading-[1.8]">
                {analysis.summary}
              </p>
            )}

            {/* Step 15, engagement */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <LikeButton
                projectId={project.id}
                initialLikes={project.likes}
                initiallyLiked={!!likedSet[project.id]}
              />
              <ShareRow path={`/design/${project.id}`} title={heading} />
            </div>
          </div>

          {project.photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-12">
              {project.photos.map((ph) => (
                <div key={ph.id} className="relative aspect-square overflow-hidden border border-hairline">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.url} alt={ph.angle ?? "space"} className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          )}

          {/* Phase 2, live design visualizer on the project photo */}
          {project.photos[0]?.url && (
            <div className="mb-12">
              <h2 className="text-[12px] tracking-[0.28em] uppercase font-semibold text-warm-white mb-6">
                Visualize the Lighting
              </h2>
              <DesignVisualizer projectId={project.id} photoUrl={project.photos[0].url} directions={DESIGN_DIRECTIONS} />
            </div>
          )}

          {/* Zones */}
          {analysis?.zones && analysis.zones.length > 0 && (
            <div className="mb-12">
              <h2 className="text-[12px] tracking-[0.28em] uppercase font-semibold text-warm-white mb-6">Lighting Zones</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {analysis.zones.map((z) => (
                  <div key={z.name} className="border border-hairline bg-night-soft p-5">
                    <p className="text-[13px] font-normal text-gold-soft mb-1.5">{z.name}</p>
                    <p className="text-[12px] font-light text-warm-muted leading-[1.7]">{z.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Budget tiers */}
          {tiers.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
              {tiers.map((t) => (
                <div
                  key={t.key}
                  className={`p-6 border ${t.key === selected?.key ? "border-gold-soft bg-gold-soft/10" : "border-hairline bg-night-soft"}`}
                >
                  <p className="text-[11px] tracking-[0.24em] uppercase font-semibold text-gold-soft mb-3">{t.label}</p>
                  <p className="font-serif text-3xl font-light">{formatPrice(t.total)}</p>
                  <p className="text-[11px] text-warm-dim mt-2">{t.itemCount} items</p>
                </div>
              ))}
            </div>
          )}

          {/* Selected product list */}
          {selected && (
            <div className="border border-hairline divide-y divide-hairline mb-8">
              {selected.lines.map((line) => (
                <div key={line.productId} className="flex items-center gap-4 p-4">
                  <div className="relative w-14 h-14 bg-night-card shrink-0 overflow-hidden">
                    <Image src={line.image} alt={line.name} fill className="object-cover" sizes="56px" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${line.slug}`} className="text-[13px] font-light text-warm-white hover:text-gold-soft transition-colors">
                      {line.name}
                    </Link>
                    <p className="text-[11px] text-warm-dim mt-0.5">{formatPrice(line.unitPrice)} each</p>
                  </div>
                  <span className="text-[12px] text-warm-muted">×{line.quantity}</span>
                  <span className="text-[13px] font-light text-gold-soft w-20 text-right">{formatPrice(line.lineTotal)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between p-4 bg-night-soft">
                <span className="text-[12px] tracking-[0.14em] uppercase text-warm-white">Total ({selected.label})</span>
                <span className="text-[16px] font-light text-gold-soft">{formatPrice(selected.total)}</span>
              </div>
            </div>
          )}

          {selected && <AddTierToCart projectId={project.id} tierKey={selected.key} />}
        </section>
      </main>
      <Footer />
    </>
  );
}
