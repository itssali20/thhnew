"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setUpOwnEmployeeProfile } from "@/actions/rbac-employees";

/**
 * Shown to a legacy admin (an ADMIN-role account that predates this RBAC
 * system and has no Employee profile, currently treated as full-access).
 * One click formally onboards them onto the Super Admin role so they appear
 * in Employee management like everyone else.
 */
export default function SetupOwnProfileBanner() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl px-6 py-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-[14px] font-semibold text-amber-900">Your account isn&apos;t onboarded as an Employee yet</p>
        <p className="text-[13px] text-amber-700 mt-1 max-w-xl">
          You currently have full access as the original admin account. Set up your own Employee profile
          (on the Super Admin role) so you show up here alongside everyone else.
        </p>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(async () => { await setUpOwnEmployeeProfile(); router.refresh(); })}
        className="bg-amber-700 text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-6 py-3 rounded-lg hover:bg-amber-800 transition-colors disabled:opacity-50 shrink-0"
      >
        {pending ? "Setting up…" : "Set Up My Employee Profile"}
      </button>
    </div>
  );
}
