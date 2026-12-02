type Status =
  | "IN_STOCK"
  | "LOW_STOCK"
  | "OUT_OF_STOCK"
  | "PRE_ORDER"
  | "COMING_SOON"
  | "BACKORDERED";

const LABELS: Record<Status, string> = {
  IN_STOCK: "In Stock",
  LOW_STOCK: "Low Stock",
  OUT_OF_STOCK: "Out of Stock",
  PRE_ORDER: "Pre-Order",
  COMING_SOON: "Coming Soon",
  BACKORDERED: "Backordered",
};

// tone: positive (green), caution (amber), negative (rose/stone), upcoming (indigo)
const TONE: Record<Status, "positive" | "caution" | "negative" | "upcoming"> = {
  IN_STOCK: "positive",
  LOW_STOCK: "caution",
  OUT_OF_STOCK: "negative",
  PRE_ORDER: "upcoming",
  COMING_SOON: "upcoming",
  BACKORDERED: "caution",
};

const LIGHT: Record<string, string> = {
  positive: "bg-emerald-50 text-emerald-700 border-emerald-200",
  caution: "bg-amber-50 text-amber-700 border-amber-200",
  negative: "bg-rose-50 text-rose-600 border-rose-200",
  upcoming: "bg-indigo-50 text-indigo-700 border-indigo-200",
};
const DARK: Record<string, string> = {
  positive: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  caution: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  negative: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  upcoming: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
};

export default function AvailabilityBadge({
  status,
  readyToShip = false,
  variant = "light",
  shipsBy,
}: {
  status: Status;
  readyToShip?: boolean;
  variant?: "light" | "dark";
  /** Pre-formatted "Ships by 07.27.26" label (see shipsByLabel), already
   * checked for expiry. Formatted upstream so this stays presentational. */
  shipsBy?: string | null;
}) {
  const tone = TONE[status];
  const cls = (variant === "dark" ? DARK : LIGHT)[tone];

  return (
    <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
      <span className={`inline-flex items-center gap-1.5 text-[11px] tracking-[0.16em] uppercase font-semibold px-2.5 py-1 rounded-full border ${cls}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-current" />
        {LABELS[status]}
      </span>
      {readyToShip && (
        <span className={`text-[11px] tracking-[0.16em] uppercase font-semibold ${variant === "dark" ? "text-gold-soft" : "text-gold-ink"}`}>
          Ready to Ship
        </span>
      )}
      {shipsBy && (
        <>
          <span aria-hidden="true" className={variant === "dark" ? "text-warm-dim" : "text-line-light"}>
            |
          </span>
          <span className={`inline-flex items-center gap-1.5 text-[11px] tracking-[0.16em] uppercase font-semibold ${variant === "dark" ? "text-warm-muted" : "text-ink-muted"}`}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M16 3v4M8 3v4M3 11h18" />
            </svg>
            {shipsBy}
          </span>
        </>
      )}
    </span>
  );
}
