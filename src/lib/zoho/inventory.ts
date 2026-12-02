import "server-only";
import path from "path";
import { readFile } from "fs/promises";
import { db } from "@/lib/db";
import {
  zohoFetch,
  zohoConfigured,
  getZohoAccessToken,
  zohoApiBase,
  zohoOrgId,
} from "./zoho-client";

/**
 * Zoho Inventory sync.
 *
 *  - syncStockLevels(): PULL, Zoho is the source of truth for stock. Walks
 *    every Zoho item, matches it to a Product by SKU, and writes the on-hand
 *    quantity into Product.stock. Run on a schedule (see /api/cron/sync-zoho-stock)
 *    or manually from the admin Products page.
 *
 *  - pushOrderToZoho(): PUSH, once an order is paid, create it in Zoho as a
 *    Contact (if needed) → Sales Order → Invoice, so their accounting/
 *    fulfillment team sees every website order without re-entering it. Fully
 *    idempotent: if the order already has zohoInvoiceId, it's a no-op.
 *
 * Both are no-ops (return a clear "not configured" result) until the four
 * ZOHO_* env vars are set, the rest of the app never breaks on a missing key.
 */

/** Shown on every Zoho sales order/invoice/shipment so the "Delivery Method" column isn't blank. */
const DELIVERY_METHOD = "UPS Ground";

/** Public base URL, used to build absolute label links inside Zoho notes. */
const APP_URL = process.env.AUTH_URL ?? "http://localhost:3000";

export type StockSyncResult =
  | { ok: true; configured: true; matched: number; updated: number; unmatched: number }
  | { ok: false; configured: false; reason: string }
  | { ok: false; configured: true; reason: string };

type ZohoItem = { item_id: string; sku: string | null; stock_on_hand?: number; available_stock?: number };

export async function syncStockLevels(): Promise<StockSyncResult> {
  if (!zohoConfigured()) {
    return { ok: false, configured: false, reason: "Zoho isn't configured yet (missing env vars)." };
  }

  const products = await db.product.findMany({
    where: { sku: { not: null } },
    select: { id: true, sku: true, zohoItemId: true },
  });
  if (products.length === 0) {
    return { ok: false, configured: true, reason: "No products have a SKU set, nothing to match against Zoho." };
  }
  const bySku = new Map(products.map((p) => [p.sku!, p]));

  let matched = 0;
  let updated = 0;
  let page = 1;
  const seenSkus = new Set<string>();

  try {
    while (true) {
      const res = await zohoFetch(`/items?page=${page}&per_page=200`);
      if (!res || !res.ok) {
        const detail = res ? await res.text() : "no token";
        return { ok: false, configured: true, reason: `Zoho /items request failed: ${detail}`.slice(0, 300) };
      }
      const json = await res.json();
      const items: ZohoItem[] = json.items ?? [];

      for (const item of items) {
        if (!item.sku) continue;
        const product = bySku.get(item.sku);
        if (!product) continue;

        matched++;
        seenSkus.add(item.sku);
        const stock = Math.max(0, Math.round(item.available_stock ?? item.stock_on_hand ?? 0));

        await db.product.update({
          where: { id: product.id },
          data: { stock, zohoItemId: item.item_id },
        });
        updated++;
      }

      const hasMore = json.page_context?.has_more_page;
      if (!hasMore) break;
      page++;
      if (page > 50) break; // safety cap
    }
  } catch (err) {
    return { ok: false, configured: true, reason: `Zoho sync failed: ${(err as Error).message}` };
  }

  const unmatched = products.filter((p) => p.sku && !seenSkus.has(p.sku)).length;
  return { ok: true, configured: true, matched, updated, unmatched };
}

/** Shape of the address fields we read off an order to map into Zoho. */
type OrderAddressFields = {
  fullName: string;
  email: string;
  phone: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  country: string;
};

/**
 * Map our order's shipping fields into a Zoho address object. Zoho uses these
 * exact keys (attention / address / street2 / city / state / zip / country /
 * phone) for both billing_address and shipping_address, this is what makes the
 * shipment's ship-to populate correctly instead of coming through blank.
 */
function zohoAddress(o: OrderAddressFields) {
  return {
    attention: o.fullName,
    address: o.line1,
    street2: o.line2 ?? "",
    city: o.city,
    state: o.state ?? "",
    zip: o.postalCode,
    country: o.country || "United States",
    phone: o.phone ?? "",
  };
}

/**
 * Ensure a product exists in Zoho as an inventory item, returning its Zoho
 * item_id. Looks it up by SKU first; if it doesn't exist yet, creates it as an
 * inventory-tracked good with opening stock so it's immediately packageable and
 * shippable. Caches the item_id on the DB Product. No-op (null) when Zoho isn't
 * configured or the product has no SKU.
 */
export async function ensureZohoItem(product: {
  id: string;
  name: string;
  sku: string | null;
  price: number;
  zohoItemId: string | null;
  stock: number;
}): Promise<string | null> {
  if (!zohoConfigured()) return null;
  if (product.zohoItemId) return product.zohoItemId;
  if (!product.sku) return null;

  // 1. Try to find an existing Zoho item with this SKU.
  const search = await zohoFetch(`/items?sku=${encodeURIComponent(product.sku)}`);
  if (search?.ok) {
    const json = await search.json();
    const found = (json.items ?? []).find((i: { sku?: string; item_id: string }) => i.sku === product.sku);
    if (found?.item_id) {
      await db.product.update({ where: { id: product.id }, data: { zohoItemId: found.item_id } });
      return found.item_id;
    }
  }

  // 2. Create it as an inventory-tracked good with opening stock.
  const openingStock = product.stock > 0 ? product.stock : 50;
  const created = await zohoFetch(`/items`, {
    method: "POST",
    body: JSON.stringify({
      name: product.name,
      sku: product.sku,
      rate: product.price,
      purchase_rate: product.price,
      product_type: "goods",
      item_type: "inventory",
      initial_stock: openingStock,
      initial_stock_rate: product.price,
    }),
  });
  if (!created?.ok) {
    console.error("[zoho] item create failed:", created ? await created.text() : "no token");
    return null;
  }
  const cj = await created.json();
  const itemId: string | null = cj.item?.item_id ?? null;
  if (itemId) {
    await db.product.update({
      where: { id: product.id },
      data: { zohoItemId: itemId, stock: openingStock },
    });
  }
  return itemId;
}

export type CatalogSeedResult = {
  ok: boolean;
  configured: boolean;
  ensured: number;
  failed: number;
  reason?: string;
};

/**
 * Ensure every listed product (by SKU) exists in Zoho as an inventory item.
 * Run once to seed Zoho, or any time after adding products. Idempotent, items
 * that already exist (by SKU) are just linked, not duplicated.
 */
export async function seedZohoCatalog(skus: string[]): Promise<CatalogSeedResult> {
  if (!zohoConfigured()) {
    return { ok: false, configured: false, ensured: 0, failed: 0, reason: "Zoho not configured" };
  }

  const products = await db.product.findMany({
    where: { sku: { in: skus } },
    select: { id: true, name: true, sku: true, price: true, zohoItemId: true, stock: true },
  });

  let ensured = 0;
  let failed = 0;
  for (const p of products) {
    const itemId = await ensureZohoItem({ ...p, price: Number(p.price) });
    if (itemId) ensured++;
    else failed++;
  }

  return { ok: failed === 0, configured: true, ensured, failed };
}

/** Upload a local product image to a Zoho item so it shows in the item's photo. */
export async function uploadZohoItemImage(itemId: string, imagePath: string): Promise<boolean> {
  if (!zohoConfigured()) return false;
  const token = await getZohoAccessToken();
  if (!token) return false;

  const abs = path.join(process.cwd(), "public", imagePath.replace(/^\//, ""));
  let bytes: Buffer;
  try {
    bytes = await readFile(abs);
  } catch {
    console.error("[zoho] item image not found on disk:", abs);
    return false;
  }

  const filename = abs.split(/[\\/]/).pop() || "image.jpg";
  const mime = /\.png$/i.test(filename)
    ? "image/png"
    : /\.webp$/i.test(filename)
      ? "image/webp"
      : "image/jpeg";

  const form = new FormData();
  form.append("image", new Blob([new Uint8Array(bytes)], { type: mime }), filename);

  const url = `${zohoApiBase()}/items/${itemId}/image?organization_id=${zohoOrgId()}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Zoho-oauthtoken ${token}` },
    body: form,
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("[zoho] item image upload failed:", res.status, await res.text().catch(() => ""));
    return false;
  }
  return true;
}

export type ImageUploadResult = { uploaded: number; failed: number; skipped: number };

/** Push each catalog product's hero image onto its linked Zoho item. */
export async function uploadZohoCatalogImages(skus: string[]): Promise<ImageUploadResult> {
  let uploaded = 0;
  let failed = 0;
  let skipped = 0;

  const products = await db.product.findMany({
    where: { sku: { in: skus }, zohoItemId: { not: null } },
    select: { image: true, zohoItemId: true },
  });

  for (const p of products) {
    if (!p.zohoItemId || !p.image) {
      skipped++;
      continue;
    }
    const ok = await uploadZohoItemImage(p.zohoItemId, p.image);
    if (ok) uploaded++;
    else failed++;
  }

  return { uploaded, failed, skipped };
}

/**
 * Find a Zoho contact by email, or create one, with the customer's billing &
 * shipping address populated so their record is complete. When a contact
 * already exists, we refresh its shipping address from this order so it stays
 * current. The per-order sales-order address (set separately) is still the
 * authoritative ship-to, so a stale contact never breaks a shipment.
 */
async function findOrCreateContact(order: OrderAddressFields): Promise<string | null> {
  const address = zohoAddress(order);

  const search = await zohoFetch(`/contacts?email=${encodeURIComponent(order.email)}`);
  if (search?.ok) {
    const json = await search.json();
    const existing = json.contacts?.[0]?.contact_id;
    if (existing) {
      // Best-effort refresh of the existing contact's addresses, never fatal.
      await zohoFetch(`/contacts/${existing}`, {
        method: "PUT",
        body: JSON.stringify({ billing_address: address, shipping_address: address }),
      }).catch(() => {});
      return existing;
    }
  }

  const created = await zohoFetch(`/contacts`, {
    method: "POST",
    body: JSON.stringify({
      contact_name: order.fullName || order.email,
      contact_type: "customer",
      email: order.email,
      ...(order.phone ? { phone: order.phone } : {}),
      billing_address: address,
      shipping_address: address,
    }),
  });
  if (!created?.ok) {
    console.error("[zoho] contact create failed:", created ? await created.text() : "no token");
    return null;
  }
  const json = await created.json();
  return json.contact?.contact_id ?? null;
}

export type OrderPushResult = { ok: boolean; skipped?: boolean; reason?: string };

/**
 * Send an order to the warehouse: push it into Zoho as
 * Contact → confirmed Sales Order → Invoice.
 *
 * The customer's shipping address is carried across on the Zoho contact
 * (billing_address + shipping_address, refreshed from this order), which the
 * sales order inherits, so the dispatcher never re-keys the address.
 *
 * This means only "the warehouse has the order and needs to prepare it".
 * It deliberately does NOT create a package or a shipment, does NOT assign a
 * tracking number, and does NOT mark the order shipped anywhere. The dispatcher
 * does that inside Zoho; we then read the real shipment back with
 * `fetchZohoShipmentForOrder`.
 *
 * Idempotent via Order.zohoInvoiceId, safe to call multiple times (e.g. retry).
 */
export async function pushOrderToZoho(orderId: string): Promise<OrderPushResult> {
  if (!zohoConfigured()) return { ok: false, skipped: true, reason: "Zoho not configured" };

  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          product: { select: { id: true, name: true, sku: true, price: true, zohoItemId: true, stock: true } },
        },
      },
    },
  });
  if (!order) return { ok: false, reason: "Order not found" };
  if (order.zohoInvoiceId) return { ok: true, skipped: true, reason: "Already synced" };

  const contactId = await findOrCreateContact(order);
  if (!contactId) return { ok: false, reason: "Could not find or create Zoho contact" };

  // Build line items as real Zoho inventory items so the order can be packaged
  // and shipped. Any product not yet in Zoho is created on the fly (self-heal)
  // via ensureZohoItem, so a shipment never fails just because an item is new.
  // Only truly product-less lines fall back to a custom summary line.
  const lineItems: Record<string, unknown>[] = [];
  let unmatchedTotal = 0;
  for (const item of order.items) {
    let zohoItemId = item.product?.zohoItemId ?? null;
    if (!zohoItemId && item.product) {
      zohoItemId = await ensureZohoItem({ ...item.product, price: Number(item.product.price) });
    }
    if (zohoItemId) {
      lineItems.push({
        item_id: zohoItemId,
        name: item.name,
        // The exact configuration the customer chose (colour · option, e.g.
        // "Matte Black · 100 ft — 12/2 — 300W Max"), so the warehouse packs
        // the right variant instead of guessing from the product name alone.
        ...(item.finish ? { description: item.finish } : {}),
        rate: Number(item.unitPrice),
        quantity: item.quantity,
      });
    } else {
      unmatchedTotal += Number(item.unitPrice) * item.quantity;
    }
  }
  if (unmatchedTotal > 0) {
    lineItems.push({ name: "Unmatched items (see THH order for detail)", rate: unmatchedTotal, quantity: 1 });
  }
  if (lineItems.length === 0) return { ok: false, reason: "No line items to push" };

  let salesOrderId = order.zohoSalesOrderId;
  if (!salesOrderId) {
    // Zoho Inventory sales orders inherit the customer's billing & shipping
    // address from the contact (set in findOrCreateContact), the API rejects
    // inline address objects here, so we intentionally don't send them.
    const soRes = await zohoFetch(`/salesorders`, {
      method: "POST",
      body: JSON.stringify({
        customer_id: contactId,
        reference_number: order.orderNumber,
        line_items: lineItems,
        shipping_charge: Number(order.shipping),
        delivery_method: DELIVERY_METHOD,
      }),
    });
    if (!soRes?.ok) {
      console.error("[zoho] sales order create failed:", soRes ? await soRes.text() : "no token");
      return { ok: false, reason: "Sales order create failed" };
    }
    const soJson = await soRes.json();
    salesOrderId = soJson.salesorder?.salesorder_id ?? null;
    if (!salesOrderId) return { ok: false, reason: "Sales order response missing id" };
    await db.order.update({ where: { id: order.id }, data: { zohoSalesOrderId: salesOrderId } });

    // Confirm the sales order. Zoho creates API sales orders in DRAFT status,
    // and a draft order can't be picked, packed or shipped by the warehouse.
    // Confirming makes it actionable for the dispatcher, it does NOT ship it.
    const confirmRes = await zohoFetch(`/salesorders/${salesOrderId}/status/confirmed`, {
      method: "POST",
    });
    if (!confirmRes?.ok) {
      console.error("[zoho] sales order confirm failed:", confirmRes ? await confirmRes.text() : "no token");
    }
  }

  const invRes = await zohoFetch(`/invoices`, {
    method: "POST",
    body: JSON.stringify({
      customer_id: contactId,
      reference_number: order.orderNumber,
      line_items: lineItems,
      shipping_charge: Number(order.shipping),
      salesorder_id: salesOrderId,
    }),
  });
  if (!invRes?.ok) {
    console.error("[zoho] invoice create failed:", invRes ? await invRes.text() : "no token");
    return { ok: false, reason: "Invoice create failed (sales order was created)" };
  }
  const invJson = await invRes.json();
  const invoiceId = invJson.invoice?.invoice_id ?? null;
  if (!invoiceId) return { ok: false, reason: "Invoice response missing id" };

  await db.order.update({
    where: { id: order.id },
    data: { zohoInvoiceId: invoiceId, zohoSyncedAt: new Date() },
  });

  return { ok: true };
}

/**
 * Read the REAL shipment back out of Zoho for an order.
 *
 * This is the inbound half of the fulfillment loop. The warehouse dispatcher
 * packs and ships the order inside Zoho and assigns the real carrier + tracking
 * number there; we poll/receive that here and only then mark the order shipped.
 *
 * We never create a shipment in Zoho ourselves, doing so would falsely mark the
 * order "Shipped" before the warehouse had actually shipped anything.
 *
 * Returns `shipped: false` while the warehouse is still preparing the order.
 */
export type ZohoShipmentLookup =
  | { ok: true; shipped: true; trackingNumber: string; carrier: string; shipDate: Date | null; zohoShipmentId: string | null }
  | { ok: true; shipped: false; reason: string }
  | { ok: false; reason: string };

type ZohoPackage = {
  package_id?: string;
  salesorder_id?: string;
  shipment_id?: string;
  shipment_order?: {
    shipment_id?: string;
    tracking_number?: string;
    carrier?: string;
    delivery_method?: string;
    shipment_date?: string;
    date?: string;
  };
  tracking_number?: string;
  carrier?: string;
  shipment_date?: string;
  status?: string;
};

export async function fetchZohoShipmentForOrder(orderId: string): Promise<ZohoShipmentLookup> {
  if (!zohoConfigured()) return { ok: false, reason: "Zoho not configured" };

  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { id: true, zohoSalesOrderId: true },
  });
  if (!order) return { ok: false, reason: "Order not found" };
  if (!order.zohoSalesOrderId) {
    return { ok: false, reason: "Order has not been sent to the warehouse yet" };
  }

  // IMPORTANT: Zoho's /packages endpoint silently ignores the salesorder_id
  // query param (verified against the live account, it returns every
  // package in the organization regardless of what's passed), so filtering
  // must happen client-side on each package's own salesorder_id field.
  // Getting this wrong means attaching a DIFFERENT customer's real tracking
  // number to this order, paginate through the full list rather than
  // trusting the first page contains this order's package.
  const packages: ZohoPackage[] = [];
  let page = 1;
  for (;;) {
    const res = await zohoFetch(`/packages?per_page=200&page=${page}`);
    if (!res?.ok) {
      console.error("[zoho] fetch packages failed:", res ? await res.text() : "no token");
      return { ok: false, reason: "Could not read packages from Zoho" };
    }
    const json = await res.json();
    const batch: ZohoPackage[] = json.packages ?? [];
    packages.push(...batch);
    const hasMore = json.page_context?.has_more_page;
    if (!hasMore || batch.length === 0 || page >= 25) break;
    page++;
  }

  const ownPackages = packages.filter((pkg) => pkg.salesorder_id === order.zohoSalesOrderId);

  // Find the first package the dispatcher has actually shipped, i.e. one that
  // carries a real tracking number.
  for (const pkg of ownPackages) {
    const so = pkg.shipment_order ?? {};
    const trackingNumber = (so.tracking_number ?? pkg.tracking_number ?? "").trim();
    if (!trackingNumber) continue;

    const carrier = (so.carrier ?? so.delivery_method ?? pkg.carrier ?? "UPS").trim() || "UPS";
    const rawDate = so.shipment_date ?? so.date ?? pkg.shipment_date ?? null;
    const shipDate = rawDate ? new Date(rawDate) : null;
    const zohoShipmentId = so.shipment_id ?? pkg.shipment_id ?? pkg.package_id ?? null;

    return {
      ok: true,
      shipped: true,
      trackingNumber,
      carrier,
      shipDate: shipDate && !Number.isNaN(shipDate.getTime()) ? shipDate : null,
      zohoShipmentId: zohoShipmentId ? String(zohoShipmentId) : null,
    };
  }

  return {
    ok: true,
    shipped: false,
    reason: ownPackages.length
      ? "Warehouse has packed the order but has not assigned a tracking number yet."
      : "Warehouse has not shipped this order yet.",
  };
}

export type ZohoShipmentPollResult =
  | { ok: true; checked: number; shipped: number; results: { order: string; result: string }[] }
  | { ok: false; reason: string };

/**
 * Check every order sitting in "Processing at Warehouse" for a real shipment
 * in Zoho, and mark it Shipped (via markOrderShipped, real tracking number
 * required) the moment one appears. This is the fallback delivery mechanism
 * for accounts whose Zoho plan doesn't include Webhooks: same rule, same
 * markOrderShipped() path, same idempotency guard as the webhook, a poll
 * instead of a push, not a second/looser path to "Shipped".
 *
 * Shared by the scheduled cron (/api/cron/poll-zoho-shipments) and the
 * "Check All Pending Shipments" button in the admin Orders page, so a manual
 * click and the automatic schedule behave identically.
 */
export async function pollPendingZohoShipments(): Promise<ZohoShipmentPollResult> {
  if (!zohoConfigured()) return { ok: false, reason: "Zoho not configured" };

  // Imported lazily, mark-shipped doesn't import this file, but keeping the
  // import local here makes that guarantee obvious and avoids a load-order cycle.
  const { markOrderShipped } = await import("@/lib/shipping/mark-shipped");

  const orders = await db.order.findMany({
    where: {
      status: "SENT_TO_WAREHOUSE",
      trackingNumber: null,
      zohoSalesOrderId: { not: null },
    },
    select: { id: true, orderNumber: true },
    take: 100,
  });

  let shipped = 0;
  let checked = 0;
  const results: { order: string; result: string }[] = [];

  for (const order of orders) {
    checked++;
    // One order's failure (e.g. a DB constraint conflict) must never abort
    // the rest of the batch, each order is fully isolated.
    try {
      const lookup = await fetchZohoShipmentForOrder(order.id);

      if (!lookup.ok) {
        results.push({ order: order.orderNumber, result: `lookup-failed: ${lookup.reason}` });
        continue;
      }
      if (!lookup.shipped) {
        results.push({ order: order.orderNumber, result: "not-shipped-yet" });
        continue;
      }

      const res = await markOrderShipped(order.id, {
        carrier: lookup.carrier,
        trackingNumber: lookup.trackingNumber,
        shippedAt: lookup.shipDate ?? undefined,
        zohoShipmentId: lookup.zohoShipmentId,
      });

      if (res.ok) {
        shipped++;
        results.push({ order: order.orderNumber, result: "shipped" });
      } else {
        results.push({ order: order.orderNumber, result: `mark-shipped-failed: ${res.error}` });
      }
    } catch (err) {
      console.error("[zoho] poll failed for order", order.orderNumber, err);
      results.push({
        order: order.orderNumber,
        result: `error: ${err instanceof Error ? err.message : "unknown"}`,
      });
    }
  }

  return { ok: true, checked, shipped, results };
}
