/**
 * Shared, client-safe review helpers and constants. No DB / server imports here
 * so this module can be imported by both client components (forms, stars) and
 * server code. DB queries live in `src/lib/reviews-db.ts` (server-only).
 */

export const MAX_REVIEW_IMAGES = 5;
export const MAX_REVIEW_BODY = 2000;
export const MIN_REVIEW_BODY = 10;

/** Order statuses that count as a completed purchase eligible to review. */
export const PURCHASED_STATUSES = [
  "PAID",
  "IN_PRODUCTION",
  "DISPATCHED",
  "DELIVERED",
] as const;

export const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

export type PublicReview = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  images: string[];
  authorName: string;
  city: string | null;
  verified: boolean;
  createdAt: string;
};

export type ReviewSummary = {
  count: number;
  average: number;
  /** distribution[5..1] = number of reviews at that rating */
  distribution: Record<number, number>;
};

/**
 * Public-facing reviewer name: first name + last initial (e.g. "Sarah M.").
 * Protects privacy while feeling personal. Falls back to "Verified Buyer".
 */
export function reviewerDisplayName(fullName: string | null | undefined): string {
  const name = (fullName ?? "").trim();
  if (!name) return "Verified Buyer";
  const parts = name.split(/\s+/);
  const first = parts[0];
  if (parts.length === 1) return first;
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${first} ${lastInitial}.`;
}

/** Round to one decimal for display (4.0, 4.3, 5.0). */
export function formatRating(average: number): string {
  return average.toFixed(1);
}

export function emptySummary(): ReviewSummary {
  return { count: 0, average: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
}
