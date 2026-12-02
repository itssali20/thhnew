"use server";

import {
  validateAddress,
  type AddressInput,
  type AddressValidationResult,
} from "@/lib/shipping/ups-address-validation";

/** Client-callable wrapper, see validateAddress for behavior. */
export async function checkShippingAddress(input: AddressInput): Promise<AddressValidationResult> {
  return validateAddress(input);
}
