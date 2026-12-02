import * as XLSX from "xlsx";
import path from "path";
import fs from "fs";
import { products } from "../src/data/products";

/** Deterministic suggested SKU from the product id, e.g. "bubble-glass-wall-sconce" -> "THH-BUBBLE-GLASS-WALL-SCONCE". */
function suggestSku(id: string): string {
  return `THH-${id.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`;
}

/** Turn a folder-name slug into a readable title, keeping "LED" uppercase. */
function titleizeSlug(slug: string): string {
  return slug
    .split("-")
    .map((w) => (w.toUpperCase() === "LED" ? "LED" : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

const PRODUCTS_DIR = path.join(process.cwd(), "public", "products");

/**
 * Folder names actually referenced by any product's image/gallery/video path
 * (products.ts often uses a different, cleaner `id`/slug than the folder name
 * itself, so we can't just compare folder name to product id).
 */
const referencedFolders = new Set(
  products.flatMap((p) => {
    const paths = [p.image, ...(p.gallery ?? []), ...(p.video ? [p.video] : [])];
    return paths
      .map((src) => src.match(/^\/products\/([^/]+)\//)?.[1])
      .filter((f): f is string => !!f);
  })
);

/** Folders in public/products that aren't referenced by any registered product. */
const unregisteredFolders = fs
  .readdirSync(PRODUCTS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !referencedFolders.has(d.name))
  .map((d) => d.name)
  .sort();

const rows = products.map((p) => ({
  "Item Name": p.name,
  SKU: suggestSku(p.id),
  Description: p.description ?? "",
  Category: p.subcategoryLabel,
  Rate: p.price,
  "Purchase Rate": "",
  "Opening Stock": 50,
  "Reorder Point": 10,
  Unit: "pcs",
  Material: p.material,
  "Model / Series": [p.series, p.model].filter(Boolean).join(" · "),
  Finishes: (p.finishes ?? []).map((f) => f.name).join(", "),
  Specs: (p.specs ?? []).map((s) => `${s.label}: ${s.value}`).join(" | "),
  "Image (reference only)": p.image,
}));

const sheet = XLSX.utils.json_to_sheet(rows);

// Reasonable column widths so it's readable without manual resizing.
sheet["!cols"] = [
  { wch: 34 }, // Item Name
  { wch: 30 }, // SKU
  { wch: 50 }, // Description
  { wch: 20 }, // Category
  { wch: 10 }, // Rate
  { wch: 14 }, // Purchase Rate
  { wch: 14 }, // Opening Stock
  { wch: 14 }, // Reorder Point
  { wch: 8 },  // Unit
  { wch: 24 }, // Material
  { wch: 24 }, // Model / Series
  { wch: 24 }, // Finishes
  { wch: 60 }, // Specs
  { wch: 40 }, // Image
];

const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, sheet, "Products");

// ── Second sheet: newly uploaded image/video folders not yet turned into
// real products on the site (no price/category/description yet). ──────────
const draftRows = unregisteredFolders.map((folder) => {
  const files = fs.readdirSync(path.join(PRODUCTS_DIR, folder));
  const images = files.filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
  const videos = files.filter((f) => /\.(mp4|mov)$/i.test(f));
  return {
    "Item Name": titleizeSlug(folder),
    SKU: suggestSku(folder),
    Description: "",
    Category: "",
    Rate: "",
    "Purchase Rate": "",
    "Opening Stock": 50,
    "Reorder Point": 10,
    Unit: "pcs",
    Material: "",
    "Folder": folder,
    "Images Found": images.length,
    "Video Found": videos.length > 0 ? "Yes" : "No",
    "Status": "NEEDS INFO — not yet live on site",
  };
});

if (draftRows.length > 0) {
  const draftSheet = XLSX.utils.json_to_sheet(draftRows);
  draftSheet["!cols"] = [
    { wch: 40 }, // Item Name
    { wch: 30 }, // SKU
    { wch: 40 }, // Description
    { wch: 18 }, // Category
    { wch: 10 }, // Rate
    { wch: 14 }, // Purchase Rate
    { wch: 14 }, // Opening Stock
    { wch: 14 }, // Reorder Point
    { wch: 8 },  // Unit
    { wch: 20 }, // Material
    { wch: 44 }, // Folder
    { wch: 12 }, // Images Found
    { wch: 12 }, // Video Found
    { wch: 30 }, // Status
  ];
  XLSX.utils.book_append_sheet(workbook, draftSheet, "New Products (Fill In)");
}

const outPath = path.join(process.cwd(), "THH-Living-Products-Zoho-Import.xlsx");
XLSX.writeFile(workbook, outPath);

console.log(`Wrote ${rows.length} live products to sheet "Products".`);
if (draftRows.length > 0) {
  console.log(
    `Wrote ${draftRows.length} draft rows to sheet "New Products (Fill In)": ${unregisteredFolders.join(", ")}`
  );
}
