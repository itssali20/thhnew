export function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(price);
}

/**
 * The "Ships by 07.27.26" label for a product's admin-set ship-by date, or
 * null when there's no date or it has already passed (a stale promise is
 * worse than none, see Product.shipsByDate).
 *
 * The column is date-only, which Prisma hands back as UTC midnight, so this
 * reads it with UTC getters. Using local getters would render the day before
 * for every customer in a negative-offset timezone, i.e. all of the US.
 */
export function shipsByLabel(date: Date | null | undefined): string | null {
  if (!date) return null;

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const target = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  if (target < todayUtc) return null;

  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const yy = String(date.getUTCFullYear()).slice(-2);
  return `Ships by ${mm}.${dd}.${yy}`;
}

/** The same date as a `yyyy-mm-dd` string for <input type="date"> defaults. */
export function toDateInputValue(date: Date | null | undefined): string {
  if (!date) return "";
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${date.getUTCFullYear()}-${mm}-${dd}`;
}

/**
 * Short, stable customer-facing account number derived from the user's DB id
 * (a long cuid, unwieldy to read aloud or type into a support chat). Purely a
 * display format, deterministic for a given id, not a stored field, so
 * support can always re-derive it from the account they're looking at
 * (see customerCodeMatches below for reverse lookup).
 */
export function customerCode(userId: string): string {
  return `THH-${userId.slice(-8).toUpperCase()}`;
}

/** True if a user's id would produce the given (case-insensitive) customer code. */
export function customerCodeMatches(userId: string, query: string): boolean {
  const q = query.trim().toUpperCase().replace(/^THH-/, "");
  return q.length > 0 && userId.slice(-8).toUpperCase() === q;
}
