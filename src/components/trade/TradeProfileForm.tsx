"use client";

import { useActionState } from "react";
import { updateTradeProfile, type TradeState } from "@/actions/trade";

type Profile = {
  companyName: string;
  website: string | null;
  phone: string | null;
  location: string | null;
  bio: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
};

const inputCls =
  "w-full border border-line-light bg-white px-4 py-3 text-[14px] text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-gold-ink transition-colors rounded-lg";

export default function TradeProfileForm({ profile }: { profile: Profile }) {
  const [state, formAction, pending] = useActionState<TradeState, FormData>(
    updateTradeProfile,
    undefined
  );

  return (
    <form action={formAction} className="space-y-5">
      {state?.ok && (
        <p className="text-[13px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
          Profile saved.
        </p>
      )}
      {state?.error && (
        <p className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Company / Studio Name">
          <input name="companyName" required defaultValue={profile.companyName} className={inputCls} />
        </Field>
        <Field label="Website">
          <input name="website" defaultValue={profile.website ?? ""} placeholder="https://" className={inputCls} />
        </Field>
        <Field label="Phone">
          <input name="phone" type="tel" defaultValue={profile.phone ?? ""} className={inputCls} />
        </Field>
        <Field label="Location">
          <input name="location" defaultValue={profile.location ?? ""} placeholder="City, State" className={inputCls} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Profile Image URL">
            <input name="avatarUrl" defaultValue={profile.avatarUrl ?? ""} placeholder="https://" className={inputCls} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="About">
            <textarea name="bio" rows={4} defaultValue={profile.bio ?? ""} placeholder="Tell clients about your work…" className={inputCls} />
          </Field>
        </div>
      </div>

      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          name="isPublic"
          defaultChecked={profile.isPublic}
          className="w-4 h-4 accent-gold-ink"
        />
        <span className="text-[13px] text-ink">
          List my studio in the public Designer Community directory
        </span>
      </label>

      <button
        type="submit"
        disabled={pending}
        className="bg-ink text-ivory text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-ink transition-colors disabled:opacity-60 rounded-lg"
      >
        {pending ? "Saving…" : "Save Profile"}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] tracking-[0.2em] uppercase font-semibold text-ink-muted mb-2">
        {label}
      </span>
      {children}
    </label>
  );
}
