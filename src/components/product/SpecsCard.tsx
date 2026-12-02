function SpecsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 2h6a1 1 0 0 1 1 1v1h1a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1V3a1 1 0 0 1 1-1z" />
      <path d="M9 11h6M9 15h6M9 7h6" />
    </svg>
  );
}

/**
 * A compact, at-a-glance specifications card shown near the buy box, so key
 * facts (wattage, rating, certification) are visible without scrolling to
 * the full Technical Specifications section further down the page. Falls
 * back to the product's own specs when a variant doesn't carry its own.
 */
export default function SpecsCard({
  heading = "Specifications",
  specs,
}: {
  heading?: string;
  specs: { label: string; value: string }[];
}) {
  if (!specs.length) return null;

  return (
    <div className="mt-8 rounded-xl border border-line-light bg-white/70 overflow-hidden">
      <div className="flex items-center gap-2.5 px-5 sm:px-6 py-4 border-b border-line-light">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold-ink/10 text-gold-ink">
          <SpecsIcon />
        </span>
        <p className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink">{heading}</p>
      </div>

      {/* Label above value, both left-aligned.
          Previously each value was pushed to the far right of its column, so
          the gap between a label and its value changed on every row and long
          values wrapped raggedly against the edge. Stacking them keeps a
          single clean left edge no matter how long the value is, and the
          two-column grid stays evenly divided rather than reflowing. */}
      {/* Hairlines come from the grid's own background showing through the
          cell gaps, so every rule lands exactly on a cell edge and no
          odd-count row is left with a dangling border. */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-line-light/70">
        {specs.map((s) => (
          <div key={s.label} className="bg-white px-5 sm:px-6 py-3.5">
            <dt className="text-[10.5px] tracking-[0.14em] uppercase text-ink-dim mb-1.5">
              {s.label}
            </dt>
            <dd className="text-[13.5px] font-medium text-ink leading-snug">{s.value}</dd>
          </div>
        ))}
        {/* An odd spec count leaves half of the final row empty, which would
            otherwise show the divider colour as a stray block. Fill it so the
            card ends on a clean edge. */}
        {specs.length % 2 === 1 && <div className="hidden sm:block bg-white" aria-hidden />}
      </dl>
    </div>
  );
}
