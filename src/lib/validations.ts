import { z } from "zod";

/**
 * Zod schemas, one source of truth for "what valid input looks like".
 * Used on the server (never trust the client) and to derive TS types.
 */

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  phone: z.string().trim().min(7, "Enter a valid phone number."),
  // Optional, so a birthday gift can be sent, never required to register.
  dateOfBirth: z.string().optional(),
  // Address, all optional; collected during registration but can be skipped
  line1: z.string().optional(),
  line2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
});

export const contactSchema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Enter a valid email address."),
  projectNature: z.string().optional(),
  brief: z.string().min(10, "Tell us a little more about your project."),
});

export const newsletterSchema = z.object({
  email: z.string().email("Enter a valid email address."),
});

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  finish: z.string().optional(),
  quantity: z.number().int().min(1).max(99).default(1),
});

export const checkoutSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  fullName: z.string().min(2, "Enter your full name."),
  line1: z.string().min(3, "Enter your street address."),
  line2: z.string().optional(),
  city: z.string().min(2, "Enter your city."),
  state: z.string().min(2, "Enter your state or province."),
  postalCode: z.string().min(3, "Enter your postal code."),
  country: z.string().min(2).default("United States"),
  phone: z.string().optional(),
  // Billing address, only required (and validated) when the customer
  // unchecks "Billing address is the same as shipping address", see placeOrder.
  billingFullName: z.string().optional(),
  billingLine1: z.string().optional(),
  billingLine2: z.string().optional(),
  billingCity: z.string().optional(),
  billingState: z.string().optional(),
  billingPostalCode: z.string().optional(),
  billingCountry: z.string().optional(),
});

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Code must be at least 3 characters.")
    .max(24, "Code is too long."),
  percentOff: z.coerce
    .number()
    .int("Discount must be a whole number.")
    .min(1, "Discount must be at least 1%.")
    .max(100, "Discount can't exceed 100%."),
});

export const warrantySchema = z.object({
  firstName:       z.string().min(2, "Enter your first name."),
  lastName:        z.string().min(2, "Enter your last name."),
  email:           z.string().email("Enter a valid email address."),
  phone:           z.string().optional(),
  orderNumber:     z.string().min(3, "Enter your order number."),
  productName:     z.string().min(2, "Enter the product name."),
  sku:             z.string().optional(),
  serialNumber:    z.string().optional(),
  placeOfPurchase: z.string().min(2, "Enter where you purchased it."),
  purchaseDate:    z.string().min(1, "Select your purchase date."),
});

export type LoginInput     = z.infer<typeof loginSchema>;
export type RegisterInput  = z.infer<typeof registerSchema>;
export type CheckoutInput  = z.infer<typeof checkoutSchema>;
export type WarrantyInput  = z.infer<typeof warrantySchema>;
