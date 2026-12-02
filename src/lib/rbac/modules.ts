import "server-only";
import type { Module, PermissionAction } from "@prisma/client";

export const MODULES: { value: Module; label: string; description: string }[] = [
  { value: "DASHBOARD", label: "Dashboard", description: "Revenue & activity overview" },
  { value: "ORDERS", label: "Orders", description: "Order lookup, status, fulfillment" },
  { value: "CUSTOMERS", label: "Customers", description: "Customer profiles & contact info" },
  { value: "PRODUCTS", label: "Products", description: "Catalog content, pricing, specs" },
  { value: "CATEGORIES", label: "Categories", description: "Category / taxonomy tree" },
  { value: "COLLECTIONS", label: "Collections", description: "Merchandising collections" },
  { value: "INVENTORY", label: "Inventory", description: "Stock levels & adjustments" },
  { value: "WAREHOUSES", label: "Warehouses", description: "Warehouse locations" },
  { value: "SHIPMENTS", label: "Shipments", description: "Fulfillment & carrier tracking" },
  { value: "ZOHO", label: "Zoho", description: "Zoho Inventory sync" },
  { value: "LIVE_CHAT", label: "Live Chat", description: "Customer support conversations" },
  { value: "RETURNS", label: "Returns", description: "Return requests" },
  { value: "REFUNDS", label: "Refunds", description: "Refund records & approval" },
  { value: "WARRANTIES", label: "Warranties", description: "Warranty registrations" },
  { value: "PRODUCT_REGISTRATION", label: "Product Registration", description: "Registered products" },
  { value: "TRADE_PROGRAM", label: "Trade Program", description: "Trade accounts & applications" },
  { value: "MEMBERSHIPS", label: "Memberships", description: "Loyalty / membership tiers" },
  { value: "CONSULTATIONS", label: "Consultations", description: "Consultation requests" },
  { value: "DISCOUNTS", label: "Discounts", description: "Coupons & promo codes" },
  { value: "MARKETING", label: "Marketing", description: "Campaigns, banners, badges" },
  { value: "REPORTS", label: "Reports", description: "Analytics & reporting" },
  { value: "NOTIFICATIONS", label: "Notifications", description: "In-app notification settings" },
  { value: "EMPLOYEES", label: "Employees", description: "Staff accounts" },
  { value: "ROLES_PERMISSIONS", label: "Roles & Permissions", description: "RBAC configuration" },
  { value: "INTEGRATIONS", label: "Integrations", description: "API credentials & webhooks" },
  { value: "WEBSITE_SETTINGS", label: "Website Settings", description: "Storefront configuration" },
  { value: "PAYMENT_SETTINGS", label: "Payment Settings", description: "Payment gateway credentials" },
  { value: "SHIPPING_SETTINGS", label: "Shipping Settings", description: "Shipping message & carriers" },
  { value: "AUDIT_LOGS", label: "Audit Logs", description: "Employee action history" },
];

export const ACTIONS: { value: PermissionAction; label: string; hint: string }[] = [
  { value: "VIEW", label: "View", hint: "See the module and its records" },
  { value: "CREATE", label: "Create", hint: "Add new records" },
  { value: "EDIT", label: "Edit", hint: "Modify existing records" },
  { value: "DELETE", label: "Delete", hint: "Remove records" },
  { value: "APPROVE", label: "Approve", hint: "Approve a request or claim" },
  { value: "ASSIGN", label: "Assign", hint: "Assign a case to an employee" },
  { value: "EXPORT", label: "Export", hint: "Download / export data" },
  { value: "REFUND", label: "Refund", hint: "Issue a refund" },
  { value: "CANCEL", label: "Cancel", hint: "Cancel an order/request" },
  { value: "CHANGE_STATUS", label: "Change Status", hint: "Move a record to a new status" },
  { value: "ADD_NOTES", label: "Add Notes", hint: "Add internal notes" },
  { value: "VIEW_SENSITIVE", label: "View Sensitive Data", hint: "Payment, cost/margin, fraud notes, secrets" },
  { value: "MANAGE_SETTINGS", label: "Manage Settings", hint: "Change module-level configuration" },
];

export const MODULE_LABEL: Record<Module, string> = Object.fromEntries(
  MODULES.map((m) => [m.value, m.label])
) as Record<Module, string>;

export const ACTION_LABEL: Record<PermissionAction, string> = Object.fromEntries(
  ACTIONS.map((a) => [a.value, a.label])
) as Record<PermissionAction, string>;
