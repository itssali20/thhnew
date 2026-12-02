import "server-only";
import type { Module, PermissionAction } from "@prisma/client";
import { MODULES } from "./modules";

const ALL_MODULES: Module[] = MODULES.map((m) => m.value);
const ALL_ACTIONS: PermissionAction[] = [
  "VIEW", "CREATE", "EDIT", "DELETE", "APPROVE", "ASSIGN", "EXPORT",
  "REFUND", "CANCEL", "CHANGE_STATUS", "ADD_NOTES", "VIEW_SENSITIVE", "MANAGE_SETTINGS",
];

export type RoleGrants = Partial<Record<Module, PermissionAction[]>>;

export type DefaultRoleDef = {
  slug: string;
  name: string;
  description: string;
  order: number;
  grants: RoleGrants;
};

/** Every module granted the same fixed action set, a convenience for the broad default roles. */
function fullGrants(modules: Module[], actions: PermissionAction[] = ALL_ACTIONS): RoleGrants {
  return Object.fromEntries(modules.map((m) => [m, actions])) as RoleGrants;
}

/**
 * The 8 initial roles, encoded exactly to the THH Living spec. Seeded once
 * (idempotent) and then fully editable by a Super Admin from Roles & Permissions
 *, including these defaults, except the two structural rules enforced in code
 * rather than data: only a Super Admin may edit the Super Admin role itself, and
 * no one may delete a Super Admin's employee record.
 */
export const DEFAULT_ROLES: DefaultRoleDef[] = [
  {
    slug: "super-admin",
    name: "Super Admin",
    description: "Full access to every module and action, including employees, roles, integrations and payment settings.",
    order: 0,
    grants: fullGrants(ALL_MODULES),
  },
  {
    slug: "admin",
    name: "Admin",
    description: "Full access to daily operations. Cannot touch the Super Admin account, roles, API secrets or payment credentials.",
    order: 1,
    grants: {
      ...fullGrants(
        ALL_MODULES.filter(
          (m) => !["ROLES_PERMISSIONS", "INTEGRATIONS", "PAYMENT_SETTINGS", "AUDIT_LOGS"].includes(m)
        )
      ),
      // Read-only on the modules that could otherwise let an Admin escalate
      // their own access or reach ownership-level settings.
      ROLES_PERMISSIONS: ["VIEW"],
      INTEGRATIONS: ["VIEW"],
      PAYMENT_SETTINGS: ["VIEW"],
      AUDIT_LOGS: ["VIEW", "EXPORT"],
    },
  },
  {
    slug: "customer-service",
    name: "Customer Service Representative",
    description: "Live chat, customer profiles, order lookup, registrations, warranty and return requests, and consultations.",
    order: 2,
    grants: {
      DASHBOARD: ["VIEW"],
      LIVE_CHAT: ["VIEW", "CREATE", "EDIT", "ASSIGN", "ADD_NOTES", "CHANGE_STATUS"],
      CUSTOMERS: ["VIEW", "EDIT", "ADD_NOTES", "CHANGE_STATUS"],
      ORDERS: ["VIEW", "ADD_NOTES"],
      PRODUCT_REGISTRATION: ["VIEW", "CREATE", "EDIT", "ADD_NOTES"],
      WARRANTIES: ["VIEW", "CREATE", "EDIT", "ADD_NOTES"],
      RETURNS: ["VIEW", "EDIT", "CHANGE_STATUS", "ADD_NOTES"],
      CONSULTATIONS: ["VIEW", "CREATE", "EDIT", "ASSIGN", "ADD_NOTES"],
      NOTIFICATIONS: ["VIEW"],
    },
  },
  {
    slug: "dispatcher",
    name: "Dispatcher / Warehouse",
    description: "Orders sent to the warehouse, shipment preparation, carrier + tracking entry, and fulfillment-relevant inventory.",
    order: 3,
    grants: {
      DASHBOARD: ["VIEW"],
      ORDERS: ["VIEW", "CHANGE_STATUS", "ADD_NOTES"],
      SHIPMENTS: ["VIEW", "CREATE", "EDIT", "CHANGE_STATUS", "ASSIGN", "EXPORT"],
      ZOHO: ["VIEW"],
      INVENTORY: ["VIEW"],
      CUSTOMERS: ["VIEW"],
      NOTIFICATIONS: ["VIEW"],
    },
  },
  {
    slug: "inventory-manager",
    name: "Inventory Manager",
    description: "Products, SKUs, stock levels, adjustments, warehouses and inventory reporting.",
    order: 4,
    grants: {
      DASHBOARD: ["VIEW"],
      PRODUCTS: ["VIEW"],
      INVENTORY: ["VIEW", "CREATE", "EDIT", "CHANGE_STATUS", "EXPORT"],
      WAREHOUSES: ["VIEW", "EDIT"],
      REPORTS: ["VIEW", "EXPORT"],
      NOTIFICATIONS: ["VIEW"],
    },
  },
  {
    slug: "product-manager",
    name: "Product Manager",
    description: "Product content, categories, collections, variants, specs, SEO fields and product-facing documents.",
    order: 5,
    grants: {
      DASHBOARD: ["VIEW"],
      PRODUCTS: ["VIEW", "CREATE", "EDIT", "DELETE", "CHANGE_STATUS"],
      CATEGORIES: ["VIEW", "CREATE", "EDIT", "DELETE"],
      COLLECTIONS: ["VIEW", "CREATE", "EDIT", "DELETE"],
      NOTIFICATIONS: ["VIEW"],
    },
  },
  {
    slug: "marketing",
    name: "Marketing",
    description: "Promotions, discount codes, campaigns, homepage banners, featured collections, product badges and newsletter.",
    order: 6,
    grants: {
      DASHBOARD: ["VIEW"],
      DISCOUNTS: ["VIEW", "CREATE", "EDIT", "DELETE"],
      MARKETING: ["VIEW", "CREATE", "EDIT", "DELETE", "EXPORT"],
      WEBSITE_SETTINGS: ["VIEW", "EDIT"],
      NOTIFICATIONS: ["VIEW"],
    },
  },
  {
    slug: "finance",
    name: "Finance / Accounting",
    description: "Orders, payments, refund records, taxes, revenue reporting, reconciliation and Zoho financial sync.",
    order: 7,
    grants: {
      DASHBOARD: ["VIEW"],
      ORDERS: ["VIEW", "VIEW_SENSITIVE", "EXPORT"],
      REFUNDS: ["VIEW", "APPROVE", "EXPORT"],
      REPORTS: ["VIEW", "EXPORT", "VIEW_SENSITIVE"],
      ZOHO: ["VIEW"],
      NOTIFICATIONS: ["VIEW"],
    },
  },
];

export const SUPER_ADMIN_SLUG = "super-admin";
