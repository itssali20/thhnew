import { getReviewSummary, productIdForSlug } from "@/lib/reviews-db";
import { formatRating } from "@/lib/reviews";
import Stars from "./Stars";

/** Small inline "★ 4.5 (12 reviews)" badge that links to the reviews section. */
export default async function ProductRatingBadge({ slug }: { slug: string }) {
  const productId = await productIdForSlug(slug);
  if (!productId) return null;

  const summary = await getReviewSummary(productId);
  if (summary.count === 0) return null;

  return (
    <a href="#reviews" className="inline-flex items-center gap-2 mb-5 group">
      <Stars rating={summary.average} size={16} />
      <span className="text-[13px] font-medium text-ink group-hover:text-gold-ink transition-colors">
        {formatRating(summary.average)}
      </span>
      <span className="text-[13px] text-ink-muted group-hover:text-gold-ink transition-colors">
        ({summary.count} review{summary.count !== 1 ? "s" : ""})
      </span>
    </a>
  );
}
