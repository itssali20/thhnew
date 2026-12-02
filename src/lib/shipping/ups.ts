import "server-only";
import { randomInt } from "crypto";
import { returnsWarehouseAddress } from "./address";
import { upsConfigured, upsApiBase, getUpsAccessToken, upsAccountNumber } from "./ups-client";

export { upsConfigured };

/**
 * UPS return-label service.
 *
 * When UPS credentials are configured (UPS_CLIENT_ID / UPS_CLIENT_SECRET /
 * UPS_ACCOUNT_NUMBER) this calls the real UPS OAuth + Shipping API to generate a
 * printable return label and tracking number. Without credentials it produces a
 * deterministic mock label so the entire returns workflow is functional in dev
 * and staging, the storefront/admin code path is identical either way.
 */

export type ReturnLabel = {
  trackingNumber: string;
  /** Where the customer downloads the label. Internal print page (mock) or a hosted PDF (UPS). */
  labelUrl: string;
  carrier: string;
  mocked: boolean;
};

export type LabelAddress = {
  name: string;
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  postalCode: string;
  country: string;
  phone?: string | null;
};

export type CreateLabelInput = {
  returnNumber: string;
  from: LabelAddress; // customer (shipping the item back)
  description: string; // merchandise description
};

/** UPS-style 1Z tracking number (mock). */
function mockTracking(): string {
  const alphabet = "ABCDEFGHIJKLMNPQRSTUVWXYZ0123456789";
  let s = "1Z";
  for (let i = 0; i < 16; i++) s += alphabet[randomInt(0, alphabet.length)];
  return s;
}

function warehouseAddress(): LabelAddress {
  return returnsWarehouseAddress();
}

const ACCOUNT = () => upsAccountNumber();

function upsAddress(a: LabelAddress) {
  return {
    AddressLine: [a.line1, a.line2].filter(Boolean) as string[],
    City: a.city,
    StateProvinceCode: a.state ?? "",
    PostalCode: a.postalCode,
    CountryCode: a.country === "United States" ? "US" : a.country,
  };
}

/** Create a real UPS print-return label. Returns null on any failure → caller falls back to mock. */
async function createRealLabel(input: CreateLabelInput): Promise<ReturnLabel | null> {
  const token = await getUpsAccessToken();
  if (!token) return null;

  const base = upsApiBase();
  const to = warehouseAddress();
  const from = input.from;

  const payload = {
    ShipmentRequest: {
      Request: { SubVersion: "1801", RequestOption: "nonvalidate" },
      Shipment: {
        Description: input.description.slice(0, 50),
        // Return Service, 9 = UPS Print Return Label (PRL)
        ReturnService: { Code: "9" },
        Shipper: {
          Name: to.name,
          ShipperNumber: ACCOUNT(),
          Phone: { Number: (to.phone ?? "8005550142").replace(/\D/g, "") },
          Address: upsAddress(to),
        },
        // On a return, the package ships FROM the customer TO the warehouse.
        ShipFrom: {
          Name: from.name,
          Phone: { Number: (from.phone ?? "0000000000").replace(/\D/g, "").slice(0, 15) || "0000000000" },
          Address: upsAddress(from),
        },
        ShipTo: {
          Name: to.name,
          Phone: { Number: (to.phone ?? "8005550142").replace(/\D/g, "") },
          Address: upsAddress(to),
        },
        // The account holder (warehouse) pays for the return shipment.
        PaymentInformation: {
          ShipmentCharge: { Type: "01", BillShipper: { AccountNumber: ACCOUNT() } },
        },
        Service: { Code: "03", Description: "Ground" }, // UPS Ground
        Package: {
          Description: input.description.slice(0, 35),
          Packaging: { Code: "02" },
          PackageWeight: { UnitOfMeasurement: { Code: "LBS" }, Weight: "3" },
        },
      },
      LabelSpecification: {
        LabelImageFormat: { Code: "GIF" },
        LabelStockSize: { Height: "6", Width: "4" },
      },
    },
  };

  try {
    const res = await fetch(`${base}/api/shipments/v1/ship`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        transId: input.returnNumber,
        transactionSrc: "thhliving-returns",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.error("[ups] label error:", res.status, await res.text());
      return null;
    }
    const json = await res.json();
    const results = json?.ShipmentResponse?.ShipmentResults;
    const tracking: string | undefined =
      results?.PackageResults?.[0]?.TrackingNumber ??
      results?.PackageResults?.TrackingNumber;
    const labelB64: string | undefined =
      results?.PackageResults?.[0]?.ShippingLabel?.GraphicImage ??
      results?.PackageResults?.ShippingLabel?.GraphicImage;

    if (!tracking) return null;

    // Persist the label image to Blob so the customer can download it.
    let labelUrl = `/account/returns/${input.returnNumber}/label`;
    if (labelB64) {
      const stored = await storeLabelImage(input.returnNumber, labelB64);
      if (stored) labelUrl = stored;
    }

    return { trackingNumber: tracking, labelUrl, carrier: "UPS", mocked: false };
  } catch (err) {
    console.error("[ups] label request failed:", err);
    return null;
  }
}

/** Store a base64 GIF label to Vercel Blob; returns its public URL or null. */
async function storeLabelImage(returnNumber: string, base64: string): Promise<string | null> {
  const token =
    process.env.BLOB_READ_WRITE_TOKEN ??
    Object.keys(process.env).find((k) => k.endsWith("_READ_WRITE_TOKEN"));
  if (!token) return null;
  try {
    const { put } = await import("@vercel/blob");
    const bytes = Buffer.from(base64, "base64");
    const blob = await put(`returns/${returnNumber}.gif`, bytes, {
      access: "public",
      addRandomSuffix: true,
      contentType: "image/gif",
      token: process.env.BLOB_READ_WRITE_TOKEN ?? process.env[token],
    });
    return blob.url;
  } catch (err) {
    console.error("[ups] label store failed:", err);
    return null;
  }
}

/**
 * Create a return shipping label. Real UPS when configured, otherwise a mock
 * label pointing at the internal printable label page.
 */
export async function createReturnLabel(input: CreateLabelInput): Promise<ReturnLabel> {
  if (upsConfigured) {
    const real = await createRealLabel(input);
    if (real) return real;
    console.warn("[ups] falling back to mock label for", input.returnNumber);
  }
  return {
    trackingNumber: mockTracking(),
    labelUrl: `/account/returns/${input.returnNumber}/label`,
    carrier: "UPS",
    mocked: true,
  };
}

export type OutboundShipmentInput = {
  orderNumber: string;
  to: LabelAddress; // customer (receiving the order)
  description: string;
};

export type OutboundShipment = {
  trackingNumber: string;
  labelUrl: string;
  carrier: string;
  mocked: boolean;
};

/** Create a real UPS outbound shipment (warehouse → customer). Null on any failure. */
async function createRealOutboundShipment(input: OutboundShipmentInput): Promise<OutboundShipment | null> {
  const token = await getUpsAccessToken();
  if (!token) return null;

  const base = upsApiBase();
  const from = warehouseAddress();
  const to = input.to;

  const payload = {
    ShipmentRequest: {
      Request: { SubVersion: "1801", RequestOption: "nonvalidate" },
      Shipment: {
        Description: input.description.slice(0, 50),
        Shipper: {
          Name: from.name,
          ShipperNumber: ACCOUNT(),
          Phone: { Number: (from.phone ?? "8005550142").replace(/\D/g, "") },
          Address: upsAddress(from),
        },
        ShipFrom: {
          Name: from.name,
          Phone: { Number: (from.phone ?? "8005550142").replace(/\D/g, "") },
          Address: upsAddress(from),
        },
        ShipTo: {
          Name: to.name,
          Phone: { Number: (to.phone ?? "0000000000").replace(/\D/g, "").slice(0, 15) || "0000000000" },
          Address: upsAddress(to),
        },
        PaymentInformation: {
          ShipmentCharge: { Type: "01", BillShipper: { AccountNumber: ACCOUNT() } },
        },
        Service: { Code: "03", Description: "Ground" }, // UPS Ground
        Package: {
          Description: input.description.slice(0, 35),
          Packaging: { Code: "02" },
          PackageWeight: { UnitOfMeasurement: { Code: "LBS" }, Weight: "5" },
        },
      },
      LabelSpecification: {
        LabelImageFormat: { Code: "GIF" },
        LabelStockSize: { Height: "6", Width: "4" },
      },
    },
  };

  try {
    const res = await fetch(`${base}/api/shipments/v1/ship`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        transId: input.orderNumber,
        transactionSrc: "thhliving-fulfillment",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.error("[ups] outbound shipment error:", res.status, await res.text());
      return null;
    }
    const json = await res.json();
    const results = json?.ShipmentResponse?.ShipmentResults;
    const tracking: string | undefined =
      results?.PackageResults?.[0]?.TrackingNumber ?? results?.PackageResults?.TrackingNumber;
    const labelB64: string | undefined =
      results?.PackageResults?.[0]?.ShippingLabel?.GraphicImage ??
      results?.PackageResults?.ShippingLabel?.GraphicImage;

    if (!tracking) return null;

    let labelUrl = `/order/${input.orderNumber}/label`;
    if (labelB64) {
      const stored = await storeLabelImage(`outbound-${input.orderNumber}`, labelB64);
      if (stored) labelUrl = stored;
    }

    return { trackingNumber: tracking, labelUrl, carrier: "UPS", mocked: false };
  } catch (err) {
    console.error("[ups] outbound shipment request failed:", err);
    return null;
  }
}

/**
 * Create the outbound UPS shipment for a dispatched order, real UPS when
 * configured, otherwise a mock shipment with a realistic tracking number so
 * the dispatch → webhook-delivery pipeline is fully exercised in dev/staging.
 */
export async function createOutboundShipment(input: OutboundShipmentInput): Promise<OutboundShipment> {
  if (upsConfigured) {
    const real = await createRealOutboundShipment(input);
    if (real) return real;
    console.warn("[ups] falling back to mock outbound shipment for", input.orderNumber);
  }
  return {
    trackingNumber: mockTracking(),
    labelUrl: `/order/${input.orderNumber}/label`,
    carrier: "UPS",
    mocked: true,
  };
}
