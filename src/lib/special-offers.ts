/** Shared, client-safe constants for the Open Box / Last Call special offers
 *  (no `server-only` import here, used from both server pages and the
 *  client-side ProductConfigurator). */

export type OpenBoxConditionValue = "LIKE_NEW" | "EXCELLENT" | "GOOD";

export const OPEN_BOX_CONDITION_LABEL: Record<OpenBoxConditionValue, string> = {
  LIKE_NEW: "Like New",
  EXCELLENT: "Excellent",
  GOOD: "Good",
};

export const LAST_CALL_MESSAGE = "Final Inventory, Limited Stock, No Restock.";
