import { cookies } from "next/headers";

const COOKIE_NAME = "guest-cart";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type GuestCartEntry = {
  slug: string;
  finish: string; // "" when no finish selected
  quantity: number;
};

export async function readGuestCart(): Promise<GuestCartEntry[]> {
  const jar = await cookies();
  const raw = jar.get(COOKIE_NAME)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GuestCartEntry[]) : [];
  } catch {
    return [];
  }
}

export async function writeGuestCart(items: GuestCartEntry[]): Promise<void> {
  const jar = await cookies();
  if (items.length === 0) {
    jar.delete(COOKIE_NAME);
  } else {
    jar.set(COOKIE_NAME, JSON.stringify(items), {
      httpOnly: true,
      sameSite: "lax",
      maxAge: MAX_AGE,
      path: "/",
    });
  }
}

export async function clearGuestCart(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

/** Encode slug+finish into a fake cart item id for CartItemControls. */
export function guestItemId(slug: string, finish: string): string {
  return `GUEST::${slug}::${finish}`;
}

/** Returns null for real DB UUIDs; parses guest ids. */
export function parseGuestItemId(id: string): { slug: string; finish: string } | null {
  if (!id.startsWith("GUEST::")) return null;
  const rest = id.slice(7);
  const sep = rest.indexOf("::");
  if (sep === -1) return { slug: rest, finish: "" };
  return { slug: rest.slice(0, sep), finish: rest.slice(sep + 2) };
}
