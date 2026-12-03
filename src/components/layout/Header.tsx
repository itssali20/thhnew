import { getNavCategories, getActiveSpaces, getActiveCollections } from "@/lib/taxonomy";
import { getActiveShippingMessage } from "@/lib/shipping-message";
import { getDefaultWarrantyTerm } from "@/lib/warranty-terms";
import { KITCHEN_BATH_SLUG } from "@/lib/kitchen-bath";
import { resolveCategoryImage } from "@/lib/category-images";
import HeaderClient from "@/components/layout/HeaderClient";

/**
 * Server wrapper, fetches the live, admin-managed category tree, spaces and
 * collections and hands them to the client component that renders the actual
 * nav/mega-menu. Keeping this split means every one of the 28 pages that
 * render <Header /> needs no changes: the public API is unchanged, only the
 * nav *content* is now database-driven instead of hardcoded.
 */
export default async function Header() {
  const [navCategories, spaces, collections, shippingMessage, warranty] = await Promise.all([
    getNavCategories(),
    getActiveSpaces(),
    getActiveCollections(),
    getActiveShippingMessage(),
    getDefaultWarrantyTerm(),
  ]);

  // Kitchen & Bath is a real CategoryNode (needed for /collections filtering)
  // but also has its own SECONDARY_NAV entry and dedicated /kitchen-bath
  // landing page, same pattern as the Collections mega-menu vs. that link.
  // Without this filter it renders twice in the mobile menu.
  const mainCollections = navCategories
    .filter((c) => c.slug !== KITCHEN_BATH_SLUG)
    .map((c) => ({
      title: c.name,
      href: c.href,
      image: resolveCategoryImage(c.slug, c.image),
      items: c.children.map((child) => ({ label: child.name, href: child.href })),
    }));
  const shopBySpace = spaces.map((s) => ({ label: s.name, href: s.href }));
  const featured = collections.map((c) => ({ label: c.name, href: c.href }));

  return (
    <HeaderClient
      mainCollections={mainCollections}
      shopBySpace={shopBySpace}
      featured={featured}
      shippingMessage={shippingMessage}
      warrantyAnnouncement={`${warranty.label}, ${warranty.text}`}
    />
  );
}
