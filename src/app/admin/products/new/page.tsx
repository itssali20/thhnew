import Link from "next/link";
import { db } from "@/lib/db";
import ProductCreateForm from "@/components/admin/ProductCreateForm";
import { flattenCategoryTree } from "@/lib/taxonomy";
import { getAllFilterGroups } from "@/lib/filters";

export const metadata = { title: "New Product, Admin" };

export default async function AdminNewProduct() {
  const [categoryNodes, spaces, collections, styles, filterGroups, giftProductOptions] = await Promise.all([
    db.categoryNode.findMany({ orderBy: [{ parentId: "asc" }, { order: "asc" }] }),
    db.space.findMany({ orderBy: { order: "asc" } }),
    db.collection.findMany({ orderBy: { order: "asc" } }),
    db.style.findMany({ orderBy: { order: "asc" } }),
    getAllFilterGroups(),
    db.product.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <Link
        href="/admin/products"
        className="text-[11px] tracking-[0.2em] uppercase font-medium text-stone-400 hover:text-stone-900 transition-colors"
      >
        ← Products
      </Link>
      <div className="mt-5 mb-10">
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">Create</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          New Product
        </h1>
      </div>
      <ProductCreateForm
        categoryOptions={flattenCategoryTree(categoryNodes)}
        spaceOptions={spaces}
        collectionOptions={collections}
        styleOptions={styles}
        filterGroups={filterGroups}
        giftProductOptions={giftProductOptions}
      />
    </div>
  );
}
