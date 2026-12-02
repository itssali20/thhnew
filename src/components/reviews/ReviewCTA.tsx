"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getReviewEligibility } from "@/actions/reviews";
import ReviewForm from "./ReviewForm";
import ReviewModal from "./ReviewModal";

type Props = {
  productId: string;
  productName: string;
  productImage?: string | null;
};

/**
 * Client island for the reviews-section header. Fetches the viewer's
 * eligibility on mount (so the product page stays static) and shows the
 * appropriate call-to-action: write, edit, or sign-in.
 */
export default function ReviewCTA({ productId, productName, productImage }: Props) {
  const router = useRouter();
  const [state, setState] = useState<{
    signedIn: boolean;
    canReview: boolean;
    alreadyReviewed: boolean;
  } | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getReviewEligibility(productId)
      .then((res) => active && setState(res))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [productId]);

  if (!state) return null;

  if (state.canReview) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center justify-center border border-ink text-ink text-[11px] tracking-[0.22em] uppercase font-semibold px-7 py-3.5 rounded-lg hover:bg-ink hover:text-ivory transition-colors"
        >
          Write a Review
        </button>
        {open && (
          <ReviewModal onClose={() => setOpen(false)} title="Write a Review">
            <ReviewForm
              productId={productId}
              productName={productName}
              productImage={productImage}
              onDone={() => setTimeout(() => { setOpen(false); router.refresh(); }, 1400)}
            />
          </ReviewModal>
        )}
      </>
    );
  }

  if (state.alreadyReviewed) {
    return (
      <p className="text-[12px] tracking-[0.16em] uppercase font-medium text-ink-muted">
        You&apos;ve already reviewed this product
      </p>
    );
  }

  if (!state.signedIn) {
    return (
      <Link
        href="/login"
        className="text-[12px] tracking-[0.16em] uppercase font-medium text-ink-muted hover:text-ink transition-colors"
      >
        Sign in to review →
      </Link>
    );
  }

  return null;
}
