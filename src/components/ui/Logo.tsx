/* THH Living brand lockup, reproduced as vector so it renders crisp at any size. */

const CREAM = "#d8c4a3";
const INK = "#111827";

function Monogram({ className, stroke }: { className?: string; stroke: string }) {
  return (
    <svg
      viewBox="0 0 340 200"
      fill="none"
      stroke={stroke}
      strokeWidth="4"
      className={className}
      aria-hidden="true"
    >
      {/* T */}
      <line x1="30" y1="44" x2="176" y2="44" />
      <line x1="92" y1="44" x2="92" y2="184" />
      {/* H */}
      <line x1="176" y1="58" x2="176" y2="184" />
      <line x1="236" y1="58" x2="236" y2="184" />
      <line x1="176" y1="121" x2="236" y2="121" />
      {/* H */}
      <line x1="248" y1="58" x2="248" y2="184" />
      <line x1="308" y1="58" x2="308" y2="184" />
      <line x1="248" y1="121" x2="308" y2="121" />
    </svg>
  );
}

/** tone="light" (default) is the cream-on-dark lockup used across the site chrome.
 * tone="dark" is black-on-white, for print surfaces like invoices where the
 * background is always white regardless of the site's dark theme. */
export default function Logo({
  variant = "compact",
  tone = "light",
}: {
  variant?: "compact" | "full";
  tone?: "light" | "dark";
}) {
  const full = variant === "full";
  const dark = tone === "dark";
  return (
    <span className="flex flex-col items-center leading-none">
      <Monogram className={full ? "w-[88px] h-[52px]" : "w-[62px] h-9"} stroke={dark ? INK : CREAM} />
      <span
        className={`font-serif font-light ${dark ? "text-ink" : "text-warm-white"} ${
          full
            ? "mt-3 text-[28px] tracking-[0.42em]"
            : "mt-2 text-[18px] tracking-[0.34em]"
        } pl-[0.34em]`}
      >
        THH LIVING
      </span>
      {full && (
        <span
          className={`mt-2.5 text-[11px] tracking-[0.22em] uppercase font-light pl-[0.42em] ${
            dark ? "text-ink-muted" : "text-[#d8c4a3]/80"
          }`}
        >
          Outdoor Living. Refined.
        </span>
      )}
    </span>
  );
}
