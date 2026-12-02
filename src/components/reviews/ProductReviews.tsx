import {
  getProductReviews,
  getReviewSummary,
  productIdForSlug,
} from "@/lib/reviews-db";
import { formatRating } from "@/lib/reviews";
import Stars from "./Stars";
import ReviewList from "./ReviewList";
import ReviewCTA from "./ReviewCTA";

/**
 * Full reviews section for a product page. `slug` is the storefront product id
 * (static data id), which maps to the DB product row that reviews hang off.
 */
export default async function ProductReviews({
  slug,
  productName,
  productImage,
}: {
  slug: string;
  productName: string;
  productImage?: string | null;
}) {
  const productId = await productIdForSlug(slug);
  if (!productId) return null;

  const [summary, reviews] = await Promise.all([
    getReviewSummary(productId),
    getProductReviews(productId),
  ]);

  const pct = (n: number) => (summary.count ? Math.round((n / summary.count) * 100) : 0);

  return (
    <section className="px-6 lg:px-14 py-14 lg:py-20 bg-ivory border-t border-line-light" id="reviews">
      <div className="max-w-[1100px] mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-ink mb-3">
              Reviews
            </p>
            <h2 className="font-serif text-3xl lg:text-[44px] font-light text-ink leading-tight">
              What Customers Say
            </h2>
          </div>
          <ReviewCTA
            productId={productId}
            productName={productName}
            productImage={productImage}
          />
        </div>

        {summary.count === 0 ? (
          <div className="bg-white border border-line-light rounded-2xl p-10 text-center">
            <div className="flex justify-center mb-4">
              <Stars rating={0} size={22} />
            </div>
            <p className="font-serif italic text-xl text-ink-muted mb-2">No reviews yet.</p>
            <p className="text-[14px] text-ink-muted">
              Be the first to share your experience once you&apos;ve received your order.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-10 lg:gap-16">
            {/* Summary */}
            <div className="lg:sticky lg:top-28 self-start">
              <div className="flex items-end gap-3 mb-2">
                <span className="font-serif text-[44px] lg:text-[64px] leading-none font-light text-ink">
                  {formatRating(summary.average)}
                </span>
                <div className="pb-2">
                  <Stars rating={summary.average} size={18} />
                  <p className="text-[13px] text-ink-muted mt-1">
                    {summary.count} review{summary.count !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-2">
                {[5, 4, 3, 2, 1].map((star) => (
                  <div key={star} className="flex items-center gap-3">
                    <span className="text-[12px] text-ink-muted w-6 shrink-0">{star}★</span>
                    <div className="flex-1 h-2 bg-line-light rounded-full overflow-hidden">
                      <div
                        className="h-2 bg-gold-ink rounded-full"
                        style={{ width: `${pct(summary.distribution[star])}%` }}
                      />
                    </div>
                    <span className="text-[12px] text-ink-dim w-8 text-right shrink-0">
                      {summary.distribution[star]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* List */}
            <ReviewList reviews={reviews} />
          </div>
        )}
      </div>
    </section>
  );
}
