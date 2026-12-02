export type WarehouseAddress = {
  name: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
};

/** The THH Living returns warehouse (label "ship to"). Overridable via env. */
export function returnsWarehouseAddress(): WarehouseAddress {
  return {
    name: "THH Living Returns",
    line1: process.env.RETURNS_ADDRESS_LINE1 ?? "1400 Distribution Way",
    line2: process.env.RETURNS_ADDRESS_LINE2 ?? "Returns Dept.",
    city: process.env.RETURNS_ADDRESS_CITY ?? "Atlanta",
    state: process.env.RETURNS_ADDRESS_STATE ?? "GA",
    postalCode: process.env.RETURNS_ADDRESS_POSTAL ?? "30301",
    country: process.env.RETURNS_ADDRESS_COUNTRY ?? "US",
    phone: process.env.RETURNS_ADDRESS_PHONE ?? "800-555-0142",
  };
}
