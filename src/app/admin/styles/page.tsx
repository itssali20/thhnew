import { db } from "@/lib/db";
import FlatTaxonomyManager from "@/components/admin/FlatTaxonomyManager";
import { createStyle, updateStyle, toggleStyleActive, deleteStyle, reorderStyle } from "@/actions/taxonomy";

export const metadata = { title: "Styles, Admin" };

export default async function AdminStylesPage() {
  const styles = await db.style.findMany({ orderBy: { order: "asc" } });

  return (
    <div>
      <div className="mb-10">
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Catalog</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Styles <span className="text-stone-300 text-3xl">({styles.length})</span>
        </h1>
        <p className="text-[14px] text-stone-500 mt-2 max-w-xl">
          Aesthetic/design style tags (Modern, Coastal, Farmhouse, …) assignable to any product
          regardless of category.
        </p>
      </div>

      <FlatTaxonomyManager
        label="Style"
        items={styles}
        actions={{ create: createStyle, update: updateStyle, toggleActive: toggleStyleActive, remove: deleteStyle, reorder: reorderStyle }}
      />
    </div>
  );
}
