"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import {
  addDesignToCart,
  saveDesign,
  captureDesignLead,
  type PhotoInput,
} from "@/actions/design";
import type { SpaceAnalysis } from "@/lib/design/analyzer";
import type { BudgetTier, TierKey } from "@/lib/design/budget";
import DesignVisualizer from "@/components/design/DesignVisualizer";
import DirectionPreview from "@/components/design/DirectionPreview";

type DesignDirection = {
  key: string;
  label: string;
  tagline: string;
  temperature: string;
  accent: string;
};

export default function DesignResult({
  projectId,
  analysis,
  designOptions,
  tiers,
  spaceType,
  photos,
  isLoggedIn,
  defaultName,
  defaultEmail,
}: {
  projectId: string;
  analysis: SpaceAnalysis;
  designOptions: readonly DesignDirection[];
  tiers: BudgetTier[];
  spaceType: string | null;
  photos: PhotoInput[];
  isLoggedIn: boolean;
  defaultName: string;
  defaultEmail: string;
}) {
  const [selectedTier, setSelectedTier] = useState<TierKey>(
    tiers.find((t) => t.key === "better")?.key ?? tiers[0].key
  );
  const [pending, startTransition] = useTransition();
  const [addedCount, setAddedCount] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);

  // Lead capture
  const [leadName, setLeadName] = useState(defaultName);
  const [leadEmail, setLeadEmail] = useState(defaultEmail);
  const [leadPhone, setLeadPhone] = useState("");
  const [leadSaved, setLeadSaved] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);

  const tier = tiers.find((t) => t.key === selectedTier) ?? tiers[0];
  const beforeImg = photos[0]?.url ?? null;

  // The recommended ("better") design's fixtures, de-duplicated by product, shown
  // shoppable directly beneath the render so the AI image ties straight to real
  // catalog products.
  const visualizerProducts = (tiers.find((t) => t.key === "better") ?? tiers[0]).lines.map((l) => ({
    slug: l.slug,
    name: l.name,
    image: l.image,
    unitPrice: l.unitPrice,
    quantity: l.quantity,
  }));

  function handleAddToCart() {
    startTransition(async () => {
      const res = await addDesignToCart(projectId, selectedTier);
      if (res.ok) {
        setAddedCount(res.count ?? tier.itemCount);
        window.dispatchEvent(new CustomEvent("cart:updated"));
      }
    });
  }

  function handleSave() {
    setNeedsAuth(false);
    startTransition(async () => {
      const res = await saveDesign(projectId);
      if (res.needsAuth) setNeedsAuth(true);
      else if (res.ok) setSaved(true);
    });
  }

  function handleLead(e: React.FormEvent) {
    e.preventDefault();
    setLeadError(null);
    startTransition(async () => {
      const res = await captureDesignLead(projectId, {
        name: leadName,
        email: leadEmail,
        phone: leadPhone,
      });
      if (res.error) setLeadError(res.error);
      else setLeadSaved(true);
    });
  }

  return (
    <section className="max-w-[1100px] mx-auto px-6 lg:px-8 py-12 lg:py-16">
      {/* Header */}
      <div className="text-center mb-14">
        <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-4">
          Your design is ready
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight">
          {spaceType ?? "Outdoor Space"} Design Concept
        </h1>
        <p className="mt-5 text-[15px] font-light text-warm-muted max-w-2xl mx-auto leading-[1.8]">
          {analysis.summary}
        </p>
      </div>

      {/* Step 5, AI Space Analysis */}
      <Block n="01" title="Space Analysis">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {analysis.source === "ai" ? (
            <span className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.16em] uppercase font-semibold text-gold-soft border border-gold-soft/40 bg-gold-soft/5 px-3 py-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" /><path d="M12 12 4 7.5M12 12l8-4.5M12 12v9" /></svg>
              AI-analyzed from your photo
            </span>
          ) : (
            <span className="text-[10px] tracking-[0.16em] uppercase font-light text-warm-dim border border-hairline px-3 py-1.5">
              Design estimate
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2 mb-5">
          {analysis.detectedElements.map((el) => (
            <span key={el} className="text-[11px] tracking-wide font-light text-warm-white border border-hairline px-3 py-1.5">
              {el}
            </span>
          ))}
        </div>
        {analysis.existingLighting && (
          <p className="text-[12px] font-light text-warm-muted mb-7 leading-relaxed">
            <span className="text-warm-white">Existing lighting:</span> {analysis.existingLighting}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {analysis.zones.map((z) => (
            <div key={z.name} className="border border-hairline bg-night-soft p-5">
              <p className="text-[13px] font-normal text-gold-soft mb-1.5">{z.name}</p>
              <p className="text-[12px] font-light text-warm-muted leading-[1.7]">{z.description}</p>
            </div>
          ))}
        </div>
      </Block>

      {/* Step 6 / Phase 2, Design directions + live visualizer */}
      <Block n="02" title="Design Directions">
        {beforeImg && (
          <div className="mb-8">
            <DesignVisualizer
              projectId={projectId}
              photoUrl={beforeImg}
              directions={designOptions}
              products={visualizerProducts}
            />
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {designOptions.map((d, i) => (
            <div key={d.key} className="border border-hairline overflow-hidden bg-night-soft">
              <div className="relative aspect-[4/3] bg-night-card overflow-hidden">
                <DirectionPreview directionKey={d.key} photoUrl={beforeImg} />
                <span className="absolute top-2 left-2 z-10 text-[9px] tracking-widest uppercase font-semibold text-night bg-warm-white/90 px-2 py-0.5">
                  Option {String.fromCharCode(65 + i)}
                </span>
              </div>
              <div className="p-4">
                <p className="text-[13px] font-normal text-warm-white">{d.label}</p>
                <p className="text-[11px] font-light text-warm-muted mt-1 leading-relaxed">{d.tagline}</p>
                <p className="text-[10px] tracking-wide uppercase text-gold-soft/80 mt-2">{d.temperature}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] font-light text-warm-dim mt-4">
          {beforeImg
            ? "Drag the slider above to preview each direction. Photorealistic AI renderings are generated on your own photo and cached for instant switching."
            : "Each tile previews the lighting character of that direction. Upload a photo of your space at the start to see these rendered on your own home."}
        </p>
      </Block>

      {/* Step 9, Budget tiers */}
      <Block n="03" title="Choose Your Budget">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {tiers.map((t) => {
            const active = t.key === selectedTier;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setSelectedTier(t.key)}
                className={`text-left p-6 border transition-all duration-200 ${
                  active
                    ? "border-gold-soft bg-gold-soft/10"
                    : "border-hairline bg-night-soft hover:border-warm-dim"
                }`}
              >
                <p className="text-[11px] tracking-[0.24em] uppercase font-semibold text-gold-soft mb-3">{t.label}</p>
                <p className="font-serif text-3xl font-light text-warm-white">{formatPrice(t.total)}</p>
                <p className="text-[12px] font-light text-warm-muted mt-2 leading-relaxed">{t.description}</p>
                <p className="text-[11px] text-warm-dim mt-3">{t.itemCount} items · {t.lines.length} product types</p>
              </button>
            );
          })}
        </div>
      </Block>

      {/* Step 7 & 8, recommendations + quantities for the selected tier */}
      <Block n="04" title={`Product List, ${tier.label}`}>
        <div className="border border-hairline divide-y divide-hairline">
          {tier.lines.map((line) => (
            <div key={line.productId} className="flex items-center gap-4 p-4">
              <div className="relative w-14 h-14 bg-night-card shrink-0 overflow-hidden">
                <Image src={line.image} alt={line.name} fill className="object-cover" sizes="56px" />
              </div>
              <div className="flex-1 min-w-0">
                <Link href={`/products/${line.slug}`} className="text-[13px] font-light text-warm-white hover:text-gold-soft transition-colors">
                  {line.name}
                </Link>
                <p className="text-[11px] text-warm-dim mt-0.5">{formatPrice(line.unitPrice)} each</p>
              </div>
              <span className="text-[12px] text-warm-muted">×{line.quantity}</span>
              <span className="text-[13px] font-light text-gold-soft w-20 text-right">{formatPrice(line.lineTotal)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between p-4 bg-night-soft">
            <span className="text-[12px] tracking-[0.14em] uppercase text-warm-white">Project Total</span>
            <span className="text-[16px] font-light text-gold-soft">{formatPrice(tier.total)}</span>
          </div>
        </div>

        {/* Step 10, actions */}
        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={pending}
            className="flex-1 bg-warm-white text-night text-[12px] tracking-[0.2em] uppercase font-medium py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
          >
            {pending ? "Adding…" : `Add Entire Project to Cart`}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={pending || saved}
            className="flex-1 border border-warm-white/30 text-warm-white text-[12px] tracking-[0.2em] uppercase font-light py-4 hover:bg-warm-white hover:text-night transition-all disabled:opacity-60"
          >
            {saved ? "✓ Saved to Account" : "Save Project"}
          </button>
        </div>

        {addedCount !== null && (
          <div className="mt-4 flex flex-wrap items-center gap-3 border border-gold-soft/40 bg-gold-soft/5 px-5 py-4 text-[13px] font-light text-warm-white">
            <span>Added {addedCount} items to your cart.</span>
            <Link href="/cart" className="text-gold-soft underline underline-offset-2 hover:text-warm-white">
              View cart →
            </Link>
          </div>
        )}
        {needsAuth && (
          <div className="mt-4 border border-hairline bg-night-soft px-5 py-4 text-[13px] font-light text-warm-muted">
            <Link href="/login?callbackUrl=/design/new" className="text-gold-soft underline underline-offset-2">Sign in</Link>{" "}
            to save this project to your account. Your design is kept below in the meantime.
          </div>
        )}
      </Block>

      {/* Step 16, lead capture */}
      <Block n="05" title="Get Your Design & Quote">
        {leadSaved ? (
          <div className="border border-gold-soft/40 bg-gold-soft/5 px-6 py-8 text-center">
            <p className="text-[15px] font-light text-warm-white">
              Thank you{leadName ? `, ${leadName.split(" ")[0]}` : ""}, a THH Living
              designer will reach out about your {spaceType?.toLowerCase() ?? "outdoor"} project.
            </p>
          </div>
        ) : (
          <form onSubmit={handleLead} className="border border-hairline bg-night-soft p-6 lg:p-8">
            <p className="text-[13px] font-light text-warm-muted mb-6 leading-relaxed">
              Send me this design, a detailed quote, and a complimentary consultation.
            </p>
            {leadError && <p className="mb-4 text-[12px] text-red-400">{leadError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
              <input
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Name"
                className="border border-hairline bg-transparent px-4 py-3 text-[13px] font-light text-warm-white placeholder:text-warm-dim focus:outline-none focus:border-gold-soft"
              />
              <input
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                type="email"
                required
                placeholder="Email *"
                className="border border-hairline bg-transparent px-4 py-3 text-[13px] font-light text-warm-white placeholder:text-warm-dim focus:outline-none focus:border-gold-soft"
              />
              <input
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                type="tel"
                placeholder="Phone"
                className="border border-hairline bg-transparent px-4 py-3 text-[13px] font-light text-warm-white placeholder:text-warm-dim focus:outline-none focus:border-gold-soft"
              />
            </div>
            <button
              type="submit"
              disabled={pending}
              className="bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-9 py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
            >
              {pending ? "Sending…" : "Send My Design"}
            </button>
          </form>
        )}
      </Block>

      <div className="text-center mt-12">
        <Link
          href="/design/new"
          className="text-[11px] tracking-[0.2em] uppercase font-light text-warm-dim hover:text-warm-white transition-colors"
        >
          ← Start a new design
        </Link>
      </div>
    </section>
  );
}

function Block({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div className="mb-14">
      <div className="flex items-center gap-4 mb-6">
        <span className="font-serif text-2xl font-light text-gold-soft/60">{n}</span>
        <h2 className="text-[12px] tracking-[0.28em] uppercase font-semibold text-warm-white">{title}</h2>
        <div className="flex-1 h-px bg-hairline" />
      </div>
      {children}
    </div>
  );
}
