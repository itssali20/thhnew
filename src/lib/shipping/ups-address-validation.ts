import "server-only";
import { getUpsAccessToken, upsApiBase, upsConfigured } from "./ups-client";

export type AddressInput = {
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
};

export type StandardizedAddress = {
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
};

export type AddressValidationResult =
  | { status: "suggested"; suggested: StandardizedAddress }
  /** Already standardized, or UPS confirmed it but nothing meaningful changed. */
  | { status: "confirmed" }
  /** Multiple candidates (usually a missing/ambiguous apt or suite), no single confident suggestion. */
  | { status: "ambiguous" }
  /** UPS has no matching record at all. Not necessarily wrong, never blocks checkout. */
  | { status: "unverifiable" }
  /** UPS unreachable/misconfigured, degrade silently, never blocks checkout. */
  | { status: "unavailable" };

type UpsAddressKeyFormat = {
  AddressLine?: string | string[];
  PoliticalDivision2?: string;
  PoliticalDivision1?: string;
  PostcodePrimaryLow?: string;
  PostcodeExtendedLow?: string;
};

function normalize(v: string): string {
  return v.trim().replace(/\s+/g, " ").toUpperCase();
}

function toStandardized(akf: UpsAddressKeyFormat): StandardizedAddress {
  const lines = Array.isArray(akf.AddressLine)
    ? akf.AddressLine
    : akf.AddressLine
    ? [akf.AddressLine]
    : [];
  const postalCode = akf.PostcodeExtendedLow
    ? `${akf.PostcodePrimaryLow}-${akf.PostcodeExtendedLow}`
    : akf.PostcodePrimaryLow ?? "";
  return {
    line1: lines[0] ?? "",
    line2: lines[1] ?? null,
    city: akf.PoliticalDivision2 ?? "",
    state: akf.PoliticalDivision1 ?? "",
    postalCode,
  };
}

/** True when the standardized candidate is materially the same as what the customer typed. */
function unchanged(input: AddressInput, suggested: StandardizedAddress): boolean {
  const inputLine2 = input.line2 ? normalize(input.line2) : "";
  const suggestedLine2 = suggested.line2 ? normalize(suggested.line2) : "";
  return (
    normalize(input.line1) === normalize(suggested.line1) &&
    inputLine2 === suggestedLine2 &&
    normalize(input.city) === normalize(suggested.city) &&
    normalize(input.state) === normalize(suggested.state) &&
    // Compare only the base 5 digits when the input didn't include a +4 of
    // its own, a customer is never expected to type the extension.
    (input.postalCode.includes("-")
      ? input.postalCode.trim() === suggested.postalCode.trim()
      : input.postalCode.trim() === suggested.postalCode.split("-")[0])
  );
}

/**
 * Validates + standardizes a US shipping address via UPS's Address
 * Validation API (the same OAuth credentials already used for labels and
 * tracking, no separate USPS account needed). Never throws and never
 * indicates the address is flatly wrong, worst case is "unverifiable" or
 * "unavailable", both non-blocking, so a UPS hiccup can never stop a real
 * checkout.
 */
export async function validateAddress(input: AddressInput): Promise<AddressValidationResult> {
  if (!upsConfigured) return { status: "unavailable" };
  const token = await getUpsAccessToken();
  if (!token) return { status: "unavailable" };

  const addressLine = [input.line1, input.line2].filter(
    (v): v is string => !!v && v.trim().length > 0
  );
  if (addressLine.length === 0 || !input.city || !input.state || !input.postalCode) {
    return { status: "unavailable" };
  }

  try {
    const res = await fetch(`${upsApiBase()}/api/addressvalidation/v1/3`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        transId: `addr-${Date.now()}`,
        transactionSrc: "thhliving-checkout",
      },
      body: JSON.stringify({
        XAVRequest: {
          AddressKeyFormat: {
            AddressLine: addressLine,
            PoliticalDivision2: input.city,
            PoliticalDivision1: input.state,
            PostcodePrimaryLow: input.postalCode.split("-")[0],
            CountryCode: "US",
          },
        },
      }),
    });

    if (!res.ok) {
      console.error("[ups-address] validation error:", res.status, await res.text());
      return { status: "unavailable" };
    }

    const json = await res.json();
    const xav = json?.XAVResponse;
    if (!xav) return { status: "unavailable" };

    if ("NoCandidatesIndicator" in xav) return { status: "unverifiable" };
    if ("AmbiguousAddressIndicator" in xav) return { status: "ambiguous" };

    const candidate = Array.isArray(xav.Candidate) ? xav.Candidate[0] : xav.Candidate;
    if (!candidate?.AddressKeyFormat) return { status: "unverifiable" };

    const suggested = toStandardized(candidate.AddressKeyFormat);
    if (unchanged(input, suggested)) return { status: "confirmed" };
    return { status: "suggested", suggested };
  } catch (err) {
    console.error("[ups-address] validation request failed:", err);
    return { status: "unavailable" };
  }
}
