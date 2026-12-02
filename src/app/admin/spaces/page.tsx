import { db } from "@/lib/db";
import FlatTaxonomyManager from "@/components/admin/FlatTaxonomyManager";
import { createSpace, updateSpace, toggleSpaceActive, deleteSpace, reorderSpace } from "@/actions/taxonomy";

export const metadata = { title: "Shop by Space, Admin" };

export default async function AdminSpacesPage() {
  const spaces = await db.space.findMany({ orderBy: { order: "asc" } });

  return (
    <div>
      <div className="mb-10">
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Catalog</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Shop by Space <span className="text-stone-300 text-3xl">({spaces.length})</span>
        </h1>
        <p className="text-[14px] text-stone-500 mt-2 max-w-xl">
          Room and application tags (Patio, Kitchen Island, Dining Room, …) that filter products
          across every category.
        </p>
      </div>

      <FlatTaxonomyManager
        label="Space"
        items={spaces}
        actions={{ create: createSpace, update: updateSpace, toggleActive: toggleSpaceActive, remove: deleteSpace, reorder: reorderSpace }}
      />
    </div>
  );
}
