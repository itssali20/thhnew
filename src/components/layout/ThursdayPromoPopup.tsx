import { getActiveThursdayPromo } from "@/lib/loyalty";
import ThursdayPromoPopupClient from "./ThursdayPromoPopupClient";

/**
 * Server wrapper for the THH Thursday popup. Loads the active promotion
 * (admin-toggled at /admin/promotions, no separate date expiry, so it stays
 * live until an admin turns it off or replaces it). The client shows it
 * 5-10s after landing, once per day.
 */
export default async function ThursdayPromoPopup() {
  const promo = await getActiveThursdayPromo();
  if (!promo) return null;

  return (
    <ThursdayPromoPopupClient
      promo={{
        id: promo.id,
        title: promo.title,
        description: promo.description,
        badge: promo.badge,
      }}
    />
  );
}
