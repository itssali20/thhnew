import Link from "next/link";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import type { BudgetTier } from "@/lib/design/budget";
import GalleryControls from "@/components/admin/GalleryControls";

export const metadata = { title: "Designs & Leads, Admin" };

const statusColors: Record<string, string> = {
  DRAFT: "bg-stone-100 text-stone-500",
  ANALYZED: "bg-blue-50 text-blue-700",
  SAVED: "bg-amber-50 text-amber-700",
  CONVERTED: "bg-emerald-50 text-emerald-700",
};

function tierTotal(tiers: BudgetTier[] | null, key: string | null): number {
  if (!tiers) return 0;
  return (tiers.find((t) => t.key === key) ?? tiers.find((t) => t.key === "better"))?.total ?? 0;
}

export default async function AdminDesignsPage() {
  const projects = await db.designProject.findMany({
    orderBy: { createdAt: "desc" },
    include: { photos: { take: 1 }, user: { select: { name: true, email: true } } },
    take: 200,
  });

  const total = projects.length;
  const leads = projects.filter((p) => p.leadEmail).length;
  const inGallery = projects.filter((p) => p.featured).length;
  const pipeline = projects.reduce(
    (sum, p) => sum + tierTotal(p.budgetTiers as unknown as BudgetTier[] | null, p.selectedTier),
    0
  );

  const stats = [
    { label: "Total Designs", value: total.toString() },
    { label: "Leads Captured", value: leads.toString() },
    { label: "Published to Gallery", value: inGallery.toString() },
    { label: "Pipeline Value", value: formatPrice(pipeline) },
  ];

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Design My Space</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">Designs &amp; Leads</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2">{s.label}</p>
            <p className="font-serif text-3xl font-light text-stone-900 truncate">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-stone-100">
          <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800">All Designs</h2>
        </div>

        {projects.length === 0 ? (
          <p className="text-[14px] text-stone-400 p-10 text-center">No design submissions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[820px]">
              <thead className="bg-stone-50 border-b border-stone-100">
                <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                  <th className="px-6 py-3.5">Space</th>
                  <th className="px-6 py-3.5">Customer / Lead</th>
                  <th className="px-6 py-3.5">Style &amp; Size</th>
                  <th className="px-6 py-3.5 text-right">Budget</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Gallery</th>
                  <th className="px-6 py-3.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {projects.map((p) => {
                  const photo = p.photos[0]?.url;
                  const total = tierTotal(p.budgetTiers as unknown as BudgetTier[] | null, p.selectedTier);
                  const name = p.user?.name ?? p.leadName ?? "Guest";
                  const email = p.user?.email ?? p.leadEmail ?? "N/A";
                  return (
                    <tr key={p.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 bg-stone-100 rounded-lg overflow-hidden shrink-0">
                            {photo ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={photo} alt={p.spaceType ?? ""} className="h-full w-full object-cover" />
                            ) : null}
                          </div>
                          <Link href={`/design/${p.id}`} className="text-[14px] font-medium text-stone-900 hover:text-amber-700 transition-colors">
                            {p.spaceType ?? "Space"}
                          </Link>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-[13px] font-medium text-stone-800">{name}</p>
                        <p className="text-[12px] text-stone-400">{email}</p>
                        {p.leadPhone && <p className="text-[11px] text-stone-400">{p.leadPhone}</p>}
                      </td>
                      <td className="px-6 py-4 text-[13px] text-stone-500">
                        {[p.style, p.projectSize].filter(Boolean).join(" · ") || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-right text-[14px] font-semibold text-stone-900">{formatPrice(total)}</td>
                      <td className="px-6 py-4">
                        <span className={`text-[10px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full ${statusColors[p.status] ?? "bg-stone-100 text-stone-600"}`}>
                          {p.status}
                        </span>
                        {p.likes > 0 && (
                          <p className="mt-1 text-[11px] text-stone-400">♥ {p.likes}</p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <GalleryControls
                          projectId={p.id}
                          initialFeatured={p.featured}
                          initialCategory={p.galleryCategory}
                          initialTitle={p.title}
                        />
                      </td>
                      <td className="px-6 py-4 text-[13px] text-stone-500 whitespace-nowrap">
                        {p.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
