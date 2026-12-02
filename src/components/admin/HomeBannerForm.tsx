"use client";

import { useActionState, useState } from "react";
import { updateHomeBanner, type AdminState } from "@/actions/admin";
import type { HomeBannerData } from "@/lib/home-banner";
import ImageUploadField from "@/components/admin/ImageUploadField";

const inputCls =
  "w-full border border-stone-200 rounded-lg px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700";
const labelCls =
  "block text-[11px] tracking-[0.16em] uppercase font-semibold text-stone-500 mb-2";

const alignText: Record<string, string> = {
  left: "items-start text-left",
  center: "items-center text-center",
  right: "items-end text-right",
};

export default function HomeBannerForm({
  banner,
}: {
  banner: HomeBannerData | null;
}) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(
    updateHomeBanner,
    undefined
  );

  const [active, setActive] = useState(banner?.active ?? false);
  const [eyebrow, setEyebrow] = useState(banner?.eyebrow ?? "");
  const [heading, setHeading] = useState(banner?.heading ?? "");
  const [body, setBody] = useState(banner?.body ?? "");
  const [ctaLabel, setCtaLabel] = useState(banner?.ctaLabel ?? "");
  const [ctaHref, setCtaHref] = useState(banner?.ctaHref ?? "");
  const [imageUrl, setImageUrl] = useState(banner?.imageUrl ?? "");
  const [align, setAlign] = useState(banner?.align ?? "left");

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
      {/* Editor */}
      <form action={formAction} className="space-y-6">
        {state?.error && (
          <p className="text-[13px] text-red-600 border border-red-200 bg-red-50 px-4 py-3 rounded-lg">
            {state.error}
          </p>
        )}
        {state?.ok && (
          <p className="text-[13px] text-emerald-700 border border-emerald-200 bg-emerald-50 px-4 py-3 rounded-lg">
            Saved, the homepage banner is now {active ? "live" : "hidden"}.
          </p>
        )}

        {/* Active toggle */}
        <label className="flex items-center justify-between gap-4 bg-stone-50 border border-stone-200 rounded-lg px-5 py-4 cursor-pointer">
          <span>
            <span className="block text-[14px] font-semibold text-stone-900">
              Show on homepage
            </span>
            <span className="block text-[12px] text-stone-500 mt-0.5">
              Turn on when a sale or event is live.
            </span>
          </span>
          <input
            type="checkbox"
            name="active"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="sr-only peer"
          />
          <span className="relative w-11 h-6 bg-stone-300 rounded-full peer-checked:bg-emerald-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:bg-white after:rounded-full after:transition-all peer-checked:after:translate-x-5" />
        </label>

        <div>
          <label className={labelCls}>Eyebrow (small label)</label>
          <input
            name="eyebrow"
            value={eyebrow}
            onChange={(e) => setEyebrow(e.target.value)}
            placeholder="Save 20% during our Independence Day Sale"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Heading *</label>
          <input
            name="heading"
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            placeholder="Independence Day Sale"
            required
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Body text</label>
          <textarea
            name="body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            placeholder="This Fourth of July, celebrate with lighting that outshines even the best fireworks."
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Button label</label>
            <input
              name="ctaLabel"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              placeholder="Shop Now"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Button link</label>
            <input
              name="ctaHref"
              value={ctaHref}
              onChange={(e) => setCtaHref(e.target.value)}
              placeholder="/collections"
              className={inputCls}
            />
          </div>
        </div>

        <ImageUploadField
          name="imageUrl"
          label="Background image"
          prefix="banner"
          required
          defaultValue={imageUrl}
          onChange={setImageUrl}
          hint="Wide, high-resolution images work best. JPG, PNG or WEBP, up to 20 MB."
        />

        <div>
          <label className={labelCls}>Text alignment</label>
          <div className="flex gap-2">
            {["left", "center", "right"].map((opt) => (
              <label
                key={opt}
                className={`flex-1 text-center text-[12px] uppercase tracking-wider font-semibold py-2.5 rounded-lg border cursor-pointer transition-colors ${
                  align === opt
                    ? "border-amber-700 bg-amber-50 text-amber-700"
                    : "border-stone-200 text-stone-500 hover:bg-stone-50"
                }`}
              >
                <input
                  type="radio"
                  name="align"
                  value={opt}
                  checked={align === opt}
                  onChange={() => setAlign(opt)}
                  className="sr-only"
                />
                {opt}
              </label>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="w-full bg-stone-900 hover:bg-stone-700 text-white text-[12px] tracking-[0.18em] uppercase font-semibold py-3.5 rounded-lg transition-colors disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save Banner"}
        </button>
      </form>

      {/* Live preview */}
      <div>
        <p className={labelCls}>Live preview</p>
        <div className="relative h-80 w-full overflow-hidden rounded-xl bg-stone-900 border border-stone-200">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt="preview"
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-stone-500 text-[13px]">
              Add a background image to preview
            </div>
          )}
          <div
            className={`absolute inset-0 ${
              align === "center"
                ? "bg-gradient-to-t from-black/80 via-black/40 to-black/50"
                : align === "right"
                ? "bg-gradient-to-l from-black/80 via-black/50 to-transparent"
                : "bg-gradient-to-r from-black/80 via-black/50 to-transparent"
            }`}
          />
          <div className="relative z-10 h-full px-8 flex">
            <div className={`flex flex-col justify-center w-full ${alignText[align]}`}>
              <div className="max-w-md">
                {eyebrow && (
                  <p className="text-[10px] tracking-[0.28em] uppercase font-semibold text-amber-300 mb-2.5">
                    {eyebrow}
                  </p>
                )}
                <p className="font-serif text-3xl font-light text-white leading-tight">
                  {heading || "Your heading here"}
                </p>
                {body && (
                  <p className="mt-3 text-[13px] font-light text-white/80 leading-relaxed">
                    {body}
                  </p>
                )}
                {ctaLabel && (
                  <span className="inline-block mt-5 bg-white text-stone-900 text-[10px] tracking-[0.2em] uppercase font-semibold px-6 py-2.5">
                    {ctaLabel}
                  </span>
                )}
              </div>
            </div>
          </div>
          {!active && (
            <div className="absolute top-3 right-3 z-20 text-[10px] tracking-widest uppercase font-bold text-white bg-black/60 px-2.5 py-1 rounded-full">
              Hidden
            </div>
          )}
        </div>
        <p className="text-[12px] text-stone-400 mt-3 leading-relaxed">
          The live banner appears near the bottom of the homepage when this is
          switched on. Changes go live as soon as you save.
        </p>
      </div>
    </div>
  );
}
