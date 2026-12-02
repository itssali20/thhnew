"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import {
  syncStockLevels,
  pushOrderToZoho,
  seedZohoCatalog,
  uploadZohoCatalogImages,
} from "@/lib/zoho/inventory";
import { syncCatalogToDb, backfillMissingSkus, allDbProductSkus } from "@/lib/catalog-sync";

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized");
  return session.user;
}

export type ZohoStockSyncState =
  | { ok: true; matched: number; updated: number; unmatched: number }
  | { ok: false; error: string };

/** Admin "Sync Stock Now" button, pulls on-hand quantities from Zoho immediately. */
export async function syncZohoStockNow(): Promise<ZohoStockSyncState> {
  await requireAdmin();
  const res = await syncStockLevels();
  if (!res.ok) return { ok: false, error: res.reason };

  revalidatePath("/admin/products");
  return { ok: true, matched: res.matched, updated: res.updated, unmatched: res.unmatched };
}

export type CatalogSyncState =
  | {
      ok: true;
      dbCreated: number;
      dbUpdated: number;
      zohoEnsured: number;
      zohoFailed: number;
      imagesUploaded: number;
    }
  | { ok: false; error: string };

/**
 * Admin "Sync Catalog to Zoho" button, mirrors the storefront catalog into
 * the Product table (so every product is orderable) and ensures every DB
 * product exists in Zoho as an inventory item with stock (so every order can
 * be packaged and shipped automatically) — both the static catalog AND any
 * product created directly in the admin panel, which has no entry in the
 * static file and previously never got pushed at all. Run after adding or
 * changing products.
 */
export async function resyncCatalogToZoho(): Promise<CatalogSyncState> {
  await requireAdmin();

  const db = await syncCatalogToDb();
  // Admin-created products can be saved with no SKU; Zoho sync matches by
  // SKU, so give every SKU-less product a deterministic one first, otherwise
  // it's invisible to seedZohoCatalog below no matter how many times this runs.
  await backfillMissingSkus();
  const skus = await allDbProductSkus();
  const zoho = await seedZohoCatalog(skus);
  if (!zoho.configured) return { ok: false, error: zoho.reason ?? "Zoho not configured." };

  // Push each product's image onto its Zoho item.
  const images = await uploadZohoCatalogImages(skus);

  revalidatePath("/admin/products");
  return {
    ok: true,
    dbCreated: db.created,
    dbUpdated: db.updated,
    zohoEnsured: zoho.ensured,
    zohoFailed: zoho.failed,
    imagesUploaded: images.uploaded,
  };
}

export type ZohoOrderPushState = { ok: boolean; error?: string };

/**
 * Admin "Push to Zoho" retry, re-attempts a failed order push on demand.
 *
 * Pushes the order only (Contact → confirmed Sales Order → Invoice) with the
 * customer's shipping address, so the warehouse can prepare it. It does NOT
 * create a shipment and does NOT mark the order shipped, the dispatcher does
 * that in Zoho. Prefer `sendOrderToWarehouse` (in admin.ts), which also moves
 * the THH order status to "Processing at Warehouse".
 */
export async function pushOrderToZohoManually(orderId: string): Promise<ZohoOrderPushState> {
  await requireAdmin();
  const res = await pushOrderToZoho(orderId);
  if (!res.ok) return { ok: false, error: res.reason ?? "Push failed." };

  revalidatePath("/admin/orders");
  return { ok: true };
}
