import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import type { BudgetTier } from "@/lib/design/budget";

export const metadata = { title: "Analytics, Admin" };

type ProjectRow = {
  userId: string | null;
  status: string;
  style: string | null;
  spaceType: string | null;
  leadEmail: string | null;
  featured: boolean;
  likes: number;
  selectedTier: string | null;
  budgetTiers: unknown;
  _count: { photos: number };
};

function tierOf(p: ProjectRow, key: string | null): BudgetTier | null {
  const tiers = p.budgetTiers as BudgetTier[] | null;
  if (!tiers) return null;
  return tiers.find((t) => t.key === key) ?? tiers.find((t) => t.key === "better") ?? tiers[0] ?? null;
}

function topCounts(entries: (string | null)[], limit = 5): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const e of entries) {
    if (!e) continue;
    map.set(e, (map.get(e) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export default async function AdminAnalyticsPage() {
  const [projects, designerUsers] = await Promise.all([
    db.designProject.findMany({
      select: {
        userId: true,
        status: true,
        style: true,
        spaceType: true,
        leadEmail: true,
        featured: true,
        likes: true,
        selectedTier: true,
        budgetTiers: true,
        _count: { select: { photos: true } },
      },
    }) as Promise<ProjectRow[]>,
    db.tradeAccount.findMany({
      where: { status: "APPROVED" },
      select: { userId: true },
    }),
  ]);

  // Designer Referrals, designs authored by approved trade members that
  // produced a lead or converted to cart.
  const designerSet = new Set(designerUsers.map((d) => d.userId));
  const designerReferrals = projects.filter(
    (p) => p.userId && designerSet.has(p.userId) && (p.status === "CONVERTED" || p.leadEmail)
  ).length;

  const uploads = projects.reduce((s, p) => s + p._count.photos, 0);
  const requests = projects.filter((p) => p.status !== "DRAFT").length;
  const leads = projects.filter((p) => p.leadEmail).length;
  const converted = projects.filter((p) => p.status === "CONVERTED");

  // Products recommended = items in the "better" tier across all analyzed designs.
  const productsRecommended = projects.reduce((s, p) => {
    const t = tierOf(p, "better");
    return s + (t?.itemCount ?? 0);
  }, 0);

  // Products purchased / revenue = the selected tier of designs that converted.
  let productsPurchased = 0;
  let revenue = 0;
  const purchasedLines = new Map<string, { name: string; qty: number }>();
  for (const p of converted) {
    const t = tierOf(p, p.selectedTier);
    if (!t) continue;
    productsPurchased += t.itemCount;
    revenue += t.total;
    for (const line of t.lines) {
      const cur = purchasedLines.get(line.slug) ?? { name: line.name, qty: 0 };
      cur.qty += line.quantity;
      purchasedLines.set(line.slug, cur);
    }
  }

  const conversionRate = requests > 0 ? (converted.length / requests) * 100 : 0;
  const totalLikes = projects.reduce((s, p) => s + p.likes, 0);
  const published = projects.filter((p) => p.featured).length;

  const topStyles = topCounts(projects.map((p) => p.style));
  const topSpaces = topCounts(projects.map((p) => p.spaceType));
  const topProducts = [...purchasedLines.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);

  const funnel = [
    { label: "Photo Uploads", value: uploads.toString(), note: "Total images submitted" },
    { label: "Design Requests", value: requests.toString(), note: "Spaces analyzed" },
    { label: "Leads Captured", value: leads.toString(), note: "CRM contacts" },
    { label: "Converted to Cart", value: converted.length.toString(), note: "Added to cart" },
  ];

  const value = [
    { label: "Products Recommended", value: productsRecommended.toLocaleString() },
    { label: "Products Purchased", value: productsPurchased.toLocaleString() },
    { label: "Revenue from Designs", value: formatPrice(revenue) },
    { label: "Conversion Rate", value: `${conversionRate.toFixed(1)}%` },
  ];

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          Design My Space
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Analytics
        </h1>
        <p className="mt-3 text-[14px] text-stone-500">
          The design-platform funnel, from uploaded photo to purchased project.
        </p>
      </div>

      {/* Funnel */}
      <div>
        <h2 className="text-[12px] tracking-[0.2em] uppercase font-semibold text-stone-500 mb-4">Funnel</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {funnel.map((s) => (
            <div key={s.label} className="admin-card p-6">
              <p className="text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-500 mb-2">{s.label}</p>
              <p className="font-serif text-3xl font-light text-stone-900">{s.value}</p>
              <p className="text-[11px] text-stone-400 mt-1.5">{s.note}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Value */}
      <div>
        <h2 className="text-[12px] tracking-[0.2em] uppercase font-semibold text-stone-500 mb-4">Products & Revenue</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {value.map((s) => (
            <div key={s.label} className="admin-card p-6">
              <p className="text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-500 mb-2">{s.label}</p>
              <p className="font-serif text-3xl font-light text-stone-900 truncate">{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <RankCard title="Top Styles" rows={topStyles} suffix="designs" />
        <RankCard title="Top Spaces" rows={topSpaces} suffix="designs" />
        <RankCard
          title="Most Purchased Products"
          rows={topProducts.map((p) => ({ label: p.name, count: p.qty }))}
          suffix="units"
        />
      </div>

      {/* Engagement */}
      <div>
        <h2 className="text-[12px] tracking-[0.2em] uppercase font-semibold text-stone-500 mb-4">Gallery & Engagement</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="admin-card p-6">
            <p className="text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-500 mb-2">Published to Gallery</p>
            <p className="font-serif text-3xl font-light text-stone-900">{published}</p>
          </div>
          <div className="admin-card p-6">
            <p className="text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-500 mb-2">Total Likes</p>
            <p className="font-serif text-3xl font-light text-stone-900">{totalLikes.toLocaleString()}</p>
          </div>
          <div className="admin-card p-6">
            <p className="text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-500 mb-2">Designer Referrals</p>
            <p className="font-serif text-3xl font-light text-stone-900">{designerReferrals}</p>
            <p className="text-[11px] text-stone-400 mt-1.5">Leads &amp; conversions from trade members</p>
          </div>
          <div className="admin-card p-6">
            <p className="text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-500 mb-2">Avg. Likes / Project</p>
            <p className="font-serif text-3xl font-light text-stone-900">
              {published > 0 ? (totalLikes / published).toFixed(1) : "0"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function RankCard({
  title,
  rows,
  suffix,
}: {
  title: string;
  rows: { label: string; count: number }[];
  suffix: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="admin-card p-6">
      <h3 className="text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-500 mb-4">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-[13px] text-stone-400">No data yet.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.label}>
              <div className="flex items-center justify-between text-[13px] mb-1">
                <span className="text-stone-700 truncate pr-3">{r.label}</span>
                <span className="text-stone-400 whitespace-nowrap">{r.count} {suffix}</span>
              </div>
              <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                <div className="h-full bg-amber-600 rounded-full" style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
