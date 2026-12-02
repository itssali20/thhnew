"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { VipTier } from "@prisma/client";
import { TIER_META, tierAllows } from "@/lib/loyalty-constants";
import { getMembershipTier } from "@/actions/loyalty";

/**
 * Runtime membership gate for product pages. Product pages are statically
 * generated, so we can't read the session at build time, instead this client
 * gate resolves the viewer's tier on mount and either reveals the purchase
 * controls or shows an exclusive "members only" lock with an Unlock CTA.
 */
export default function MemberGate({
  minTier,
  children,
}: {
  minTier?: VipTier | null;
  children: React.ReactNode;
}) {
  const gated = !!minTier && minTier !== "MEMBER";
  const [status, setStatus] = useState<"loading" | "allowed" | "locked">(
    gated ? "loading" : "allowed"
  );
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    if (!gated) return;
    let active = true;
    getMembershipTier().then((tier) => {
      if (!active) return;
      setIsGuest(!tier);
      setStatus(tier && tierAllows(tier, minTier!) ? "allowed" : "locked");
    });
    return () => {
      active = false;
    };
  }, [gated, minTier]);

  if (status === "allowed") return <>{children}</>;

  if (status === "loading") {
    return (
      <div className="mb-7 space-y-3" aria-hidden>
        <div className="h-14 w-full bg-night-card animate-pulse" />
        <div className="h-14 w-full bg-night-card/60 animate-pulse" />
      </div>
    );
  }

  const label = TIER_META[minTier as VipTier].label;

  return (
    <div className="mb-7 border border-gold-soft/40 bg-night-card p-7 text-center">
      <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-gold-soft/50">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-gold-soft" aria-hidden="true">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      </div>
      <p className="font-serif text-[22px] font-light text-warm-white leading-snug mb-2">
        Available Exclusively for {label} Members
      </p>
      <p className="text-[13px] font-light text-warm-muted leading-relaxed mb-6 max-w-sm mx-auto">
        This piece is reserved for our {label} clients and above.
        {isGuest
          ? " Sign in or begin your membership to unlock it."
          : " Continue your membership journey to unlock access."}
      </p>
      <Link
        href="/membership"
        className="inline-flex items-center gap-2.5 bg-gold-soft text-night text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-bright transition-colors duration-300"
      >
        Unlock Membership Benefits
        <span aria-hidden>→</span>
      </Link>
    </div>
  );
}
