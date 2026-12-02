/**
 * Specification field sets, scoped per product category.
 *
 * A cable, a transformer, a connector and a light fixture describe themselves
 * in entirely different terms, so each category gets its own fields rather than
 * one shared schema. The admin picks a category on the product, and the variant
 * editor then offers exactly those fields, each with its own unit hint and
 * placeholder, so a voltage value can't end up under "Max Watts".
 */

export type SpecField = {
  /** Stored as the attribute label, and shown in the specification panel. */
  label: string;
  /** Unit shown beside the input, keeps entries consistent between variants. */
  unit?: string;
  placeholder: string;
  /** Marks the value the selectable button shows, e.g. Length for cables. */
  primary?: boolean;
};

export type VariantCategory = {
  id: string;
  label: string;
  /** Default heading above the option buttons, e.g. "Select Cable Length". */
  selectorHeading: string;
  fields: SpecField[];
};

export const VARIANT_CATEGORIES: VariantCategory[] = [
  {
    id: "cable",
    label: "Cable",
    selectorHeading: "Select Cable Length",
    fields: [
      { label: "Length", unit: "ft", placeholder: "100", primary: true },
      { label: "Wire Gauge", unit: "AWG", placeholder: "12/2" },
      { label: "Conductors", placeholder: "2 Conductor" },
      { label: "Voltage Rating", unit: "V", placeholder: "12" },
      { label: "Max Watt Capacity", unit: "W", placeholder: "300" },
    ],
  },
  {
    id: "extension",
    label: "Extension Cable",
    selectorHeading: "Select Cable Length",
    fields: [
      { label: "Length", unit: "ft", placeholder: "50", primary: true },
      { label: "Voltage", unit: "V", placeholder: "12" },
      { label: "Watt Capacity", unit: "W", placeholder: "300" },
      { label: "Connector Type", placeholder: "Waterproof Connector" },
      { label: "Compatibility", placeholder: "Fits all THH landscape fixtures" },
    ],
  },
  {
    id: "transformer",
    label: "Transformer",
    selectorHeading: "Select Transformer Capacity",
    fields: [
      { label: "Watt Capacity", unit: "W", placeholder: "300", primary: true },
      { label: "Input Voltage", unit: "V", placeholder: "120" },
      { label: "Output Voltage", unit: "V", placeholder: "12" },
      { label: "Control Type", placeholder: "Wi-Fi / Timer / Photocell" },
    ],
  },
  {
    id: "connector",
    label: "Connector",
    selectorHeading: "Select Pack Quantity",
    fields: [
      { label: "Pack Quantity", placeholder: "Pack of 10", primary: true },
      { label: "Connector Type", placeholder: "Waterproof Connector" },
      { label: "Wire Compatibility", placeholder: "Low voltage landscape wire" },
      { label: "Wire Gauge Range", unit: "AWG", placeholder: "12–16" },
      { label: "Max Voltage", unit: "V", placeholder: "12" },
    ],
  },
  {
    id: "fixture",
    label: "Light Fixture",
    selectorHeading: "Select Wattage",
    fields: [
      { label: "Wattage", unit: "W", placeholder: "12", primary: true },
      { label: "Dimensions", placeholder: '18" H x 6" W' },
      { label: "Voltage", unit: "V", placeholder: "12" },
      { label: "Color Temperature", unit: "K", placeholder: "3000" },
      { label: "Beam Angle", unit: "°", placeholder: "36" },
    ],
  },
  {
    id: "size",
    label: "Size Only",
    selectorHeading: "Select Size",
    fields: [{ label: "Size", placeholder: '18"', primary: true }],
  },

  /* ── Kitchen & Bath ─────────────────────────────────────────────────
     Finish is the primary selector across the department (Matte Black,
     Brushed Gold, Chrome, Brushed Nickel), it's how these products are
     actually shopped, so it drives the option buttons and the rest of the
     fields describe the specific piece. */
  {
    id: "kitchen-sink",
    label: "Kitchen Sink",
    selectorHeading: "Select Size",
    fields: [
      { label: "Size", unit: "in", placeholder: "30", primary: true },
      { label: "Finish", placeholder: "Brushed Stainless" },
      { label: "Installation", placeholder: "Undermount / Drop-in / Workstation" },
      { label: "Bowl Configuration", placeholder: "Single Bowl" },
      { label: "Material", placeholder: "16-Gauge Stainless Steel" },
      { label: "Bowl Depth", unit: "in", placeholder: "10" },
      { label: "Drain Position", placeholder: "Offset Rear" },
    ],
  },
  {
    id: "faucet",
    label: "Faucet",
    selectorHeading: "Select Finish",
    fields: [
      { label: "Finish", placeholder: "Matte Black", primary: true },
      { label: "Style", placeholder: "Pull-Down / Bridge / Widespread" },
      { label: "Mount Type", placeholder: "Deck Mount" },
      { label: "Hole Configuration", placeholder: "Single Hole" },
      { label: "Spout Height", unit: "in", placeholder: "16" },
      { label: "Spout Reach", unit: "in", placeholder: "9" },
      { label: "Flow Rate", unit: "GPM", placeholder: "1.8" },
    ],
  },
  {
    id: "shower-system",
    label: "Shower System",
    selectorHeading: "Select Finish",
    fields: [
      { label: "Finish", placeholder: "Brushed Gold", primary: true },
      { label: "Configuration", placeholder: "Rainfall + Handheld" },
      { label: "Shower Head Size", unit: "in", placeholder: "12" },
      { label: "Valve Type", placeholder: "Thermostatic" },
      { label: "Function Count", placeholder: "3 Function" },
      { label: "Flow Rate", unit: "GPM", placeholder: "2.5" },
      { label: "Mount Type", placeholder: "Wall Mount" },
    ],
  },
  {
    id: "bath-accessory",
    label: "Bath Accessory",
    selectorHeading: "Select Finish",
    fields: [
      { label: "Finish", placeholder: "Brushed Nickel", primary: true },
      { label: "Type", placeholder: "Towel Bar / Robe Hook / Paper Holder" },
      { label: "Size", unit: "in", placeholder: "24" },
      { label: "Material", placeholder: "Solid Brass" },
      { label: "Mount Type", placeholder: "Wall Mount" },
    ],
  },
];

/**
 * The finishes Kitchen & Bath products are offered in, used as the colour
 * swatches on a product page. Hex values are the swatch colour only, the
 * real product photo per finish is uploaded per variant in the admin panel.
 */
export const KITCHEN_BATH_FINISHES: { name: string; color: string }[] = [
  { name: "Matte Black", color: "#1C1C1A" },
  { name: "Brushed Gold", color: "#C0A16B" },
  { name: "Chrome", color: "#C8CCCE" },
  { name: "Brushed Nickel", color: "#9A9B98" },
];

export function findVariantCategory(id: string | null | undefined): VariantCategory | undefined {
  if (!id) return undefined;
  return VARIANT_CATEGORIES.find((c) => c.id === id);
}
