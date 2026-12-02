import "server-only";
import { db } from "@/lib/db";

/** Single editable homepage banner, one row, fixed id. */
export const HOME_BANNER_ID = "home-banner";

export type HomeBannerData = NonNullable<
  Awaited<ReturnType<typeof getHomeBanner>>
>;

/**
 * Active banner for the public homepage. Read directly so an admin save shows
 * up immediately; the save action also calls `revalidatePath("/")` so any
 * cached render of the homepage is refreshed.
 */
export async function getActiveHomeBanner() {
  const banner = await db.homeBanner.findUnique({
    where: { id: HOME_BANNER_ID },
  });
  return banner && banner.active ? banner : null;
}

/** Raw banner record for the admin editor (includes inactive). */
export async function getHomeBanner() {
  return db.homeBanner.findUnique({ where: { id: HOME_BANNER_ID } });
}
