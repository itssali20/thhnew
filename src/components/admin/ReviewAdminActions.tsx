"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setReviewStatus, deleteReview } from "@/actions/admin-reviews";

export default function ReviewAdminActions({
  reviewId,
  status,
}: {
  reviewId: string;
  status: "PUBLISHED" | "HIDDEN";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      await setReviewStatus(reviewId, status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED");
      router.refresh();
    });
  }

  function remove() {
    if (!confirm("Delete this review permanently?")) return;
    startTransition(async () => {
      await deleteReview(reviewId);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className="text-[10.5px] tracking-[0.1em] uppercase font-semibold px-3 py-1.5 rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200 disabled:opacity-50"
      >
        {status === "PUBLISHED" ? "Hide" : "Publish"}
      </button>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        className="text-[10.5px] tracking-[0.1em] uppercase font-semibold px-3 py-1.5 rounded-full bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50"
      >
        Delete
      </button>
    </div>
  );
}
