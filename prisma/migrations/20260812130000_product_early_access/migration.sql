-- Early Access: hide a product from ineligible-tier customers everywhere on
-- the storefront (not just a locked buy button) until an admin publishes it.
ALTER TABLE "Product" ADD COLUMN "earlyAccess" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Product" ADD COLUMN "minTier" "VipTier";
