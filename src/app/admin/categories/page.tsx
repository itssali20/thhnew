import { db } from "@/lib/db";
import CategoryTreeManager from "@/components/admin/CategoryTreeManager";
import TaxonomySeedButton from "@/components/admin/TaxonomySeedButton";
import { resolveCategoryImage } from "@/lib/category-images";

export const metadata = { title: "Categories, Admin" };

export default async function AdminCategoriesPage() {
  const nodes = await db.categoryNode.findMany({ orderBy: [{ parentId: "asc" }, { order: "asc" }] });

  return (
    <div>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Catalog</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
            Categories <span className="text-stone-300 text-3xl">({nodes.length})</span>
          </h1>
          <p className="text-[14px] text-stone-500 mt-2 max-w-xl">
            Main categories, subcategories, and child categories, nest to any depth by picking a
            parent. Changes here update the site navigation and collection filters immediately.
          </p>
        </div>
        <TaxonomySeedButton />
      </div>

      <CategoryTreeManager
        items={nodes.map((n) => ({
          id: n.id,
          name: n.name,
          slug: n.slug,
          parentId: n.parentId,
          order: n.order,
          active: n.active,
          // The photo actually showing on the homepage right now, an admin
          // upload if one exists, otherwise the same curated/generic
          // fallback CategoryGrid falls back to, never a blank thumbnail
          // for a category that already has a real live photo.
          image: n.parentId ? n.image : resolveCategoryImage(n.slug, n.image),
          hasCustomImage: !!n.image,
          depth: 0,
        }))}
      />
    </div>
  );
}
