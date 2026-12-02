import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import Stars from "@/components/reviews/Stars";
import ReviewAdminActions from "@/components/admin/ReviewAdminActions";

export const metadata = { title: "Reviews, Admin" };

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;
  const query = q?.trim() ?? "";
  const statusFilter = status === "HIDDEN" || status === "PUBLISHED" ? status : undefined;

  const [reviews, total, published, hidden, agg] = await Promise.all([
    db.review.findMany({
      where: {
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(query
          ? {
              OR: [
                { authorName: { contains: query, mode: "insensitive" } },
                { body: { contains: query, mode: "insensitive" } },
                { product: { name: { contains: query, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: { product: { select: { name: true, slug: true, image: true } } },
      take: 200,
    }),
    db.review.count(),
    db.review.count({ where: { status: "PUBLISHED" } }),
    db.review.count({ where: { status: "HIDDEN" } }),
    db.review.aggregate({ where: { status: "PUBLISHED" }, _avg: { rating: true } }),
  ]);

  const avg = agg._avg.rating ?? 0;

  const stats = [
    { label: "Total Reviews", value: total.toString() },
    { label: "Published", value: published.toString() },
    { label: "Hidden", value: hidden.toString() },
    { label: "Avg. Rating", value: avg ? avg.toFixed(2) : "N/A" },
  ];

  const filters: { label: string; href: string; active: boolean }[] = [
    { label: "All", href: "/admin/reviews", active: !statusFilter },
    { label: "Published", href: "/admin/reviews?status=PUBLISHED", active: statusFilter === "PUBLISHED" },
    { label: "Hidden", href: "/admin/reviews?status=HIDDEN", active: statusFilter === "HIDDEN" },
  ];

  return (
    <div>
      <div className="mb-8">
        <p className="text-[11px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Commerce</p>
        <h1 className="font-serif text-3xl lg:text-4xl font-normal text-stone-900">Product Reviews</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-[#e6ded0] bg-white p-5">
            <p className="text-[11px] tracking-[0.16em] uppercase font-semibold text-stone-400 mb-2">{s.label}</p>
            <p className="font-serif text-3xl font-light text-stone-900">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters + search */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex gap-2">
          {filters.map((f) => (
            <Link
              key={f.label}
              href={f.href}
              className={`text-[11px] tracking-[0.1em] uppercase font-semibold px-4 py-2 rounded-full transition-colors ${
                f.active ? "bg-amber-700 text-white" : "bg-white border border-[#e6ded0] text-stone-500 hover:text-stone-900"
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>
        <form className="flex gap-2">
          {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
          <input
            name="q"
            defaultValue={query}
            placeholder="Search reviews, products, authors…"
            className="rounded-lg border border-[#e6ded0] bg-white px-4 py-2 text-[13px] text-stone-900 outline-none focus:border-amber-700 min-w-[240px]"
          />
          <button type="submit" className="text-[11px] tracking-[0.1em] uppercase font-semibold px-4 py-2 rounded-lg bg-stone-900 text-white hover:bg-amber-700 transition-colors">
            Search
          </button>
        </form>
      </div>

      {/* List */}
      {reviews.length === 0 ? (
        <div className="rounded-xl border border-[#e6ded0] bg-white p-12 text-center">
          <p className="text-stone-500">No reviews found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-xl border border-[#e6ded0] bg-white p-5">
              <div className="flex items-start gap-4">
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                  {r.product?.image && (
                    <Image src={r.product.image} alt={r.product.name} fill className="object-cover" sizes="56px" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {r.product?.slug ? (
                      <Link href={`/products/${r.product.slug}`} className="text-[14px] font-semibold text-stone-900 hover:text-amber-700 transition-colors">
                        {r.product.name}
                      </Link>
                    ) : (
                      <span className="text-[14px] font-semibold text-stone-900">{r.product?.name ?? "Product"}</span>
                    )}
                    <Stars rating={r.rating} size={13} />
                    <span
                      className={`text-[10px] tracking-widest uppercase font-semibold px-2 py-0.5 rounded-full ${
                        r.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>

                  <p className="mt-1 text-[12px] text-stone-500">
                    <span className="font-medium text-stone-700">{r.authorName}</span>
                    {r.city && <span> · {r.city}</span>}
                    {r.verified && <span className="text-emerald-700"> · Verified</span>}
                    <span> · {fmtDate(r.createdAt)}</span>
                  </p>

                  {r.title && <p className="mt-2 text-[13.5px] font-semibold text-stone-900">{r.title}</p>}
                  <p className="mt-1 text-[13.5px] text-stone-600 leading-[1.7] whitespace-pre-line">{r.body}</p>

                  {r.images.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {r.images.map((url) => (
                        <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="relative h-14 w-14 overflow-hidden rounded-lg border border-[#e6ded0]">
                          <Image src={url} alt="" fill className="object-cover" sizes="56px" />
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="mt-3">
                    <ReviewAdminActions reviewId={r.id} status={r.status} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
