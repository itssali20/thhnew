import { db } from "@/lib/db";
import FlatTaxonomyManager from "@/components/admin/FlatTaxonomyManager";
import { createCollection, updateCollection, toggleCollectionActive, deleteCollection, reorderCollection } from "@/actions/taxonomy";

export const metadata = { title: "Collections, Admin" };

export default async function AdminCollectionsPage() {
  const collections = await db.collection.findMany({ orderBy: { order: "asc" } });

  return (
    <div>
      <div className="mb-10">
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Catalog</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Collections <span className="text-stone-300 text-3xl">({collections.length})</span>
        </h1>
        <p className="text-[14px] text-stone-500 mt-2 max-w-xl">
          Merchandising groupings (New Arrivals, Best Sellers, RGB Collection, …) shown across the
          site and filterable on the collections page.
        </p>
      </div>

      <FlatTaxonomyManager
        label="Collection"
        items={collections}
        actions={{ create: createCollection, update: updateCollection, toggleActive: toggleCollectionActive, remove: deleteCollection, reorder: reorderCollection }}
      />
    </div>
  );
}
