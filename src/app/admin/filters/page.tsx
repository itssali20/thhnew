import { getAllFilterGroups } from "@/lib/filters";
import FilterManager from "@/components/admin/FilterManager";

export const metadata = { title: "Product Filters, Admin" };

export default async function AdminFiltersPage() {
  const groups = await getAllFilterGroups();

  return (
    <div>
      <div className="mb-10">
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Catalog</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Product Filters <span className="text-stone-300 text-3xl">({groups.length})</span>
        </h1>
        <p className="text-[14px] text-stone-500 mt-2 max-w-2xl">
          Attribute facets shown on the storefront filter bar, Finish, Color, Light Color / CCT,
          Dimmable, Smart Compatible, Width / Size, and any you add. Manage the options here, then
          assign them to each product on its edit page. Product Type, Room (Shop by Space) and Style
          are managed under their own Catalog sections; Price and Availability are automatic.
        </p>
      </div>

      <FilterManager groups={groups} />
    </div>
  );
}
