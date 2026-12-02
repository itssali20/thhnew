-- Kitchen & Bath department. The customer-facing taxonomy (Kitchen Sinks,
-- Shower Systems, ...) lives in the admin-managed CategoryNode tree, this
-- enum value exists only because Product.category is a required column.
ALTER TYPE "Category" ADD VALUE IF NOT EXISTS 'kitchenbath';
