"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { getPendingReviewPrompts } from "@/actions/reviews";
import type { ReviewableItem } from "@/lib/reviews-db";
import ReviewModal from "./ReviewModal";
import ReviewForm from "./ReviewForm";

const DISMISS_KEY = "tth_review_dismissed";
const SESSION_FLAG = "tth_review_checked";

function getDismissed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(DISMISS_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function addDismissed(productId: string) {
  try {
    const next = Array.from(new Set([...getDismissed(), productId]));
    localStorage.setItem(DISMISS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

/**
 * Global gate that, once per browser-tab session, checks whether the signed-in
 * user has delivered-and-unreviewed products and, if so, invites them to
 * review. Dismissing a product hides it locally; they can always review later
 * from the account "Reviews" tab. Hidden on admin/auth routes.
 */
export default function ReviewPromptGate() {
  const pathname = usePathname();
  const router = useRouter();
  const [items, setItems] = useState<ReviewableItem[]>([]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [writing, setWriting] = useState(false);

  const skip =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/checkout");

  useEffect(() => {
    if (skip) return;
    if (sessionStorage.getItem(SESSION_FLAG)) return;
    sessionStorage.setItem(SESSION_FLAG, "1");

    let active = true;
    getPendingReviewPrompts()
      .then((prompts) => {
        if (!active) return;
        const dismissed = getDismissed();
        const pending = prompts.filter((p) => !dismissed.includes(p.productId));
        if (pending.length > 0) {
          // Record every prompted product immediately so this only ever appears
          // once per delivered item, closing (X), "Maybe later", or reviewing
          // all stop it from returning on later visits. Unreviewed products stay
          // reviewable from the account "Reviews" tab and the product page.
          pending.forEach((p) => addDismissed(p.productId));
          setItems(pending);
          setOpen(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // Run once on first eligible mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!open || skip || items.length === 0) return null;

  const current = items[index];
  if (!current) return null;

  function dismissCurrent() {
    addDismissed(current.productId);
    const remaining = items.filter((_, i) => i !== index);
    if (remaining.length === 0) {
      setOpen(false);
    } else {
      setItems(remaining);
      setIndex(0);
      setWriting(false);
    }
  }

  return (
    <ReviewModal
      title={writing ? "Leave a Review" : "Your order was delivered!"}
      onClose={() => setOpen(false)}
    >
      {writing ? (
        <ReviewForm
          productId={current.productId}
          productName={current.name}
          productImage={current.image}
          onDone={() => {
            setTimeout(() => {
              dismissCurrent();
              router.refresh();
            }, 1400);
          }}
        />
      ) : (
        <div className="text-center">
          <span className="relative mx-auto mb-5 block h-24 w-24 overflow-hidden rounded-xl bg-ivory-soft">
            <Image src={current.image} alt={current.name} fill className="object-cover" sizes="96px" />
          </span>
          <p className="text-[15px] text-ink-muted leading-relaxed mb-1">
            We&apos;d love to hear what you think about
          </p>
          <p className="font-serif text-xl text-ink mb-4">{current.name}</p>
          <p className="text-[14px] text-ink-muted leading-relaxed mb-7 max-w-sm mx-auto">
            Leave a review and help other customers shop with confidence.
          </p>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setWriting(true)}
              className="w-full bg-ink text-ivory text-[11px] tracking-[0.22em] uppercase font-semibold px-8 py-4 rounded-lg hover:bg-gold-ink transition-colors"
            >
              Leave a Review
            </button>
            <button
              type="button"
              onClick={dismissCurrent}
              className="text-[12px] tracking-[0.16em] uppercase font-medium text-ink-muted hover:text-ink transition-colors"
            >
              Maybe later
            </button>
          </div>

          {items.length > 1 && (
            <p className="mt-5 text-[12px] text-ink-dim">
              {items.length - 1} more {items.length - 1 === 1 ? "product" : "products"} to review
            </p>
          )}
        </div>
      )}
    </ReviewModal>
  );
}
