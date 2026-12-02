"use client";

import { useRef, useState, useTransition } from "react";
import {
  SPACE_TYPES,
  PHOTO_ANGLES,
  PROJECT_TYPES,
  PROPERTY_TYPES,
  PROJECT_SIZES,
  BUDGET_RANGES,
  STYLES,
  DESIGN_GOALS,
  ACCEPTED_FILE_EXT,
  MAX_PHOTOS,
} from "@/lib/design/constants";
import {
  uploadDesignPhoto,
  generateDesign,
  type GenerateResult,
  type PhotoInput,
} from "@/actions/design";
import DesignResult from "@/components/design/DesignResult";
import AuthGateModal from "@/components/warranty/AuthGateModal";

type Step = 1 | 2 | 3 | 4 | 5;

const STEP_LABELS = ["Upload", "Details", "Style", "Goals", "Generate"];

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left px-5 py-3.5 border text-[13px] font-light tracking-[0.02em] transition-all duration-200 ${
        active
          ? "border-gold-soft bg-gold-soft/10 text-warm-white"
          : "border-hairline text-warm-muted hover:border-warm-dim hover:text-warm-white"
      }`}
    >
      {children}
    </button>
  );
}

export default function DesignWizard({
  isLoggedIn,
  defaultName,
  defaultEmail,
}: {
  isLoggedIn: boolean;
  defaultName: string;
  defaultEmail: string;
}) {
  const [step, setStep] = useState<Step>(1);
  const [error, setError] = useState<string | null>(null);

  // Step 1, photos
  const [photos, setPhotos] = useState<PhotoInput[]>([]);
  const [angle, setAngle] = useState<string>(PHOTO_ANGLES[0]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Step 2, details
  const [spaceType, setSpaceType] = useState<string | null>(null);
  const [projectType, setProjectType] = useState<string | null>(null);
  const [propertyType, setPropertyType] = useState<string | null>(null);
  const [projectSize, setProjectSize] = useState<string | null>(null);
  const [budgetRange, setBudgetRange] = useState<string | null>(null);

  // Step 3, style
  const [style, setStyle] = useState<string | null>(null);

  // Step 4, goals
  const [goals, setGoals] = useState<string[]>([]);

  // Result
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<
    Extract<GenerateResult, { ok: true }> | null
  >(null);

  // Registration gate: every visitor must be signed in before the AI render
  // runs, both so we capture them as a lead and so the design can be tied to
  // a real account. isLoggedIn is the server-rendered snapshot at page load;
  // authed additionally flips true the moment the gate modal succeeds, no
  // full page reload needed to unlock Generate.
  const [authed, setAuthed] = useState(isLoggedIn);
  const [authGateOpen, setAuthGateOpen] = useState(false);

  function toggleGoal(g: string) {
    setGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (photos.length >= MAX_PHOTOS) break;
        const fd = new FormData();
        fd.append("file", file);
        fd.append("angle", angle);
        const res = await uploadDesignPhoto(fd);
        if (res.ok && res.url) {
          setPhotos((prev) => [...prev, { url: res.url!, angle: res.angle ?? null }]);
        } else {
          setError(res.error ?? "Upload failed.");
        }
      }
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function removePhoto(url: string) {
    setPhotos((prev) => prev.filter((p) => p.url !== url));
  }

  // Gates the AI render behind registration: a signed-in visitor generates
  // immediately, anyone else sees the sign-in/create-account modal first, and
  // generation runs automatically the moment that succeeds (see handleAuthed).
  function handleGenerate() {
    if (!authed) {
      setAuthGateOpen(true);
      return;
    }
    runGenerate();
  }

  function runGenerate() {
    setError(null);
    startTransition(async () => {
      const res = await generateDesign({
        spaceType,
        photos,
        projectType,
        propertyType,
        projectSize,
        budgetRange,
        style,
        goals,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setResult(res);
    });
  }

  function handleAuthed() {
    setAuthed(true);
    setAuthGateOpen(false);
    runGenerate();
  }

  // Per-step gating, a photo is required to generate a real, personalized
  // design (the visualizer + AI relighting work from the customer's own image).
  const canNext =
    step === 1
      ? photos.length > 0 && !!spaceType
      : step === 2
      ? !!projectType && !!projectSize && !!budgetRange
      : step === 3
      ? !!style
      : step === 4
      ? goals.length > 0
      : true;

  if (result) {
    return (
      <DesignResult
        projectId={result.projectId}
        analysis={result.analysis}
        designOptions={result.designOptions}
        tiers={result.tiers}
        spaceType={spaceType}
        photos={photos}
        isLoggedIn={isLoggedIn}
        defaultName={defaultName}
        defaultEmail={defaultEmail}
      />
    );
  }

  return (
    <section className="max-w-[1000px] mx-auto px-6 lg:px-8 py-12 lg:py-16">
      {/* Progress */}
      <div className="flex items-center gap-2 mb-12">
        {STEP_LABELS.map((label, i) => {
          const n = (i + 1) as Step;
          return (
            <div key={label} className="flex items-center gap-2 flex-1 last:flex-none">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-medium transition-colors ${
                    n < step
                      ? "bg-gold-soft text-night"
                      : n === step
                      ? "bg-warm-white text-night"
                      : "border border-hairline text-warm-dim"
                  }`}
                >
                  {n < step ? "✓" : n}
                </span>
                <span
                  className={`text-[11px] tracking-[0.16em] uppercase font-light hidden sm:inline ${
                    n === step ? "text-warm-white" : "text-warm-dim"
                  }`}
                >
                  {label}
                </span>
              </div>
              {i < STEP_LABELS.length - 1 && (
                <div className={`flex-1 h-px ${n < step ? "bg-gold-soft/50" : "bg-hairline"}`} />
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <p className="mb-8 text-[13px] font-light text-red-400 border border-red-400/30 bg-red-400/5 px-4 py-3">
          {error}
        </p>
      )}

      {/* STEP 1, Upload + space type */}
      {step === 1 && (
        <div>
          <h2 className="font-serif text-3xl lg:text-4xl font-light mb-3">Upload your space</h2>
          <p className="text-[14px] font-light text-warm-muted mb-8 leading-relaxed">
            A photo is required, it&apos;s what we relight and design on. Add up to {MAX_PHOTOS} photos
            of your outdoor area. JPG, PNG, WEBP or HEIC · max 20 MB each.
          </p>

          <h3 className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted mb-4">
            Add at least one photo *
          </h3>

          {/* Angle + upload */}
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <select
              value={angle}
              onChange={(e) => setAngle(e.target.value)}
              className="border border-hairline bg-night-soft text-warm-white text-[13px] font-light px-4 py-3 focus:outline-none focus:border-gold-soft"
            >
              {PHOTO_ANGLES.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading || photos.length >= MAX_PHOTOS}
              className="border border-warm-white/30 text-warm-white text-[11px] tracking-[0.2em] uppercase font-light px-6 py-3 hover:bg-warm-white hover:text-night transition-all disabled:opacity-40"
            >
              {uploading ? "Uploading…" : "+ Add photo"}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPTED_FILE_EXT}
              multiple
              hidden
              onChange={(e) => handleFiles(e.target.files)}
            />
          </div>

          {photos.length === 0 && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full mb-8 border border-dashed border-hairline rounded-sm py-12 text-center hover:border-gold-soft/50 transition-colors group"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-hairline group-hover:border-gold-soft/50 mb-4 transition-colors">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="text-gold-soft">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <path d="M17 8l-5-5-5 5" />
                  <path d="M12 3v13" />
                </svg>
              </span>
              <p className="text-[13px] font-light text-warm-white">Click to upload a photo of your space</p>
              <p className="text-[11px] font-light text-warm-dim mt-1">Required to generate your design</p>
            </button>
          )}

          {photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
              {photos.map((p) => (
                <div key={p.url} className="relative aspect-square overflow-hidden border border-hairline group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.angle ?? "space"} className="h-full w-full object-cover" />
                  <span className="absolute bottom-0 inset-x-0 bg-night/80 text-[10px] tracking-wide text-warm-white px-2 py-1">
                    {p.angle}
                  </span>
                  <button
                    type="button"
                    onClick={() => removePhoto(p.url)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-night/80 text-warm-white text-[12px] opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <h3 className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted mb-4">
            What kind of space is this? *
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {SPACE_TYPES.map((s) => (
              <Chip key={s} active={spaceType === s} onClick={() => setSpaceType(s)}>
                {s}
              </Chip>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2, details */}
      {step === 2 && (
        <div className="space-y-10">
          <div>
            <h2 className="font-serif text-3xl lg:text-4xl font-light mb-8">Project details</h2>
            <h3 className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted mb-4">Project type *</h3>
            <div className="grid grid-cols-2 gap-3">
              {PROJECT_TYPES.map((t) => (
                <Chip key={t} active={projectType === t} onClick={() => setProjectType(t)}>{t}</Chip>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted mb-4">Property type</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {PROPERTY_TYPES.map((t) => (
                <Chip key={t} active={propertyType === t} onClick={() => setPropertyType(t)}>{t}</Chip>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted mb-4">Project size *</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PROJECT_SIZES.map((s) => (
                <Chip key={s.value} active={projectSize === s.value} onClick={() => setProjectSize(s.value)}>{s.value}</Chip>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted mb-4">Budget range *</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {BUDGET_RANGES.map((b) => (
                <Chip key={b.value} active={budgetRange === b.value} onClick={() => setBudgetRange(b.value)}>{b.value}</Chip>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STEP 3, style */}
      {step === 3 && (
        <div>
          <h2 className="font-serif text-3xl lg:text-4xl font-light mb-3">Choose your style</h2>
          <p className="text-[14px] font-light text-warm-muted mb-8">Pick the aesthetic direction for your design.</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {STYLES.map((s) => (
              <Chip key={s} active={style === s} onClick={() => setStyle(s)}>{s}</Chip>
            ))}
          </div>
        </div>
      )}

      {/* STEP 4, goals */}
      {step === 4 && (
        <div>
          <h2 className="font-serif text-3xl lg:text-4xl font-light mb-3">Your design goals</h2>
          <p className="text-[14px] font-light text-warm-muted mb-8">Select all that apply, we prioritize products around these.</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {DESIGN_GOALS.map((g) => (
              <Chip key={g} active={goals.includes(g)} onClick={() => toggleGoal(g)}>{g}</Chip>
            ))}
          </div>
        </div>
      )}

      {/* STEP 5, review + generate */}
      {step === 5 && (
        <div>
          <h2 className="font-serif text-3xl lg:text-4xl font-light mb-3">Ready to design</h2>
          <p className="text-[14px] font-light text-warm-muted mb-8">
            We&apos;ll analyze your space and build a complete design with products, quantities and budgets.
          </p>
          <div className="border border-hairline bg-night-soft p-7 space-y-3 mb-8">
            <Summary label="Space" value={spaceType} />
            <Summary label="Photos" value={photos.length ? `${photos.length} uploaded` : "None"} />
            <Summary label="Project" value={[projectType, propertyType].filter(Boolean).join(" · ") || null} />
            <Summary label="Size" value={projectSize} />
            <Summary label="Budget" value={budgetRange} />
            <Summary label="Style" value={style} />
            <Summary label="Goals" value={goals.join(", ") || null} />
          </div>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={pending}
            className="w-full bg-warm-white text-night text-[12px] tracking-[0.24em] uppercase font-medium py-5 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
          >
            {pending ? "Designing your space…" : authed ? "Generate My Design →" : "Sign In to Generate My Design →"}
          </button>
          {!authed && (
            <p className="mt-3 text-center text-[12px] font-light text-warm-dim">
              Sign in or create a free account to generate your AI design.
            </p>
          )}
        </div>
      )}

      {/* Nav */}
      <div className="flex items-center justify-between mt-12 pt-8 border-t border-hairline">
        <button
          type="button"
          onClick={() => setStep((s) => (s > 1 ? ((s - 1) as Step) : s))}
          disabled={step === 1 || pending}
          className="text-[11px] tracking-[0.2em] uppercase font-light text-warm-dim hover:text-warm-white transition-colors disabled:opacity-30"
        >
          ← Back
        </button>
        {step < 5 && (
          <button
            type="button"
            onClick={() => { setError(null); setStep((s) => (s + 1) as Step); }}
            disabled={!canNext}
            className="bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-40"
          >
            Continue →
          </button>
        )}
      </div>

      <AuthGateModal
        open={authGateOpen}
        onClose={() => setAuthGateOpen(false)}
        onAuthed={handleAuthed}
        defaultMode="signup"
        prefill={{ name: defaultName || undefined, email: defaultEmail || undefined }}
        subtitle="Create a free account (or sign in) to generate your AI design, this saves your project and lets our team follow up with your quote."
      />
    </section>
  );
}

function Summary({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-start justify-between gap-6 text-[13px]">
      <span className="text-warm-dim tracking-wide">{label}</span>
      <span className={`text-right font-light ${value ? "text-warm-white" : "text-warm-dim"}`}>
        {value ?? "N/A"}
      </span>
    </div>
  );
}
