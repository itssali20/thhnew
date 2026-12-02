/**
 * Phase 2, Design Visualizer render specs (client-safe).
 *
 * Today the "after" image is a deterministic night-relighting *simulation*
 * applied to the customer's own photo entirely in the browser (CSS filters +
 * layered light glows), so it works instantly with no AI key. When an image
 * model is connected, `renderDesignPhoto` returns a real generated image URL
 * and the visualizer shows that instead, the contract below is the fallback.
 */

export type GlowKind = "path" | "wall" | "accent";

export type LightGlow = {
  /** Position as a percentage of the image box. */
  x: number;
  y: number;
  /** Glow radius in px at a 1000px-wide reference, scaled by the container. */
  r: number;
  kind: GlowKind;
};

export type RenderSpec = {
  key: string;
  label: string;
  /** CSS filter stack that turns a daytime photo into an evening base. */
  filter: string;
  /** Vignette strength 0 to 1 for the dusk falloff. */
  vignette: number;
  /** Ordered palette; single-color directions repeat index 0. */
  palette: string[];
  /** True when the palette should cycle across lights (RGB / holiday). */
  multicolor: boolean;
};

/**
 * A plausible outdoor lighting layout used when we don't have AI-detected
 * coordinates: a foreground path-light run, side wall washes and a few accents.
 */
export const LIGHT_LAYOUT: LightGlow[] = [
  // Foreground path lights (low, bright, larger)
  { x: 16, y: 88, r: 95, kind: "path" },
  { x: 33, y: 84, r: 80, kind: "path" },
  { x: 50, y: 82, r: 74, kind: "path" },
  { x: 67, y: 84, r: 80, kind: "path" },
  { x: 84, y: 88, r: 95, kind: "path" },
  // Side wall washes / uplights
  { x: 8, y: 54, r: 150, kind: "wall" },
  { x: 92, y: 54, r: 150, kind: "wall" },
  { x: 26, y: 60, r: 70, kind: "accent" },
  { x: 74, y: 60, r: 70, kind: "accent" },
  // Central accent
  { x: 50, y: 48, r: 120, kind: "wall" },
];

export const RENDER_SPECS: Record<string, RenderSpec> = {
  "luxury-modern": {
    key: "luxury-modern",
    label: "Luxury Modern",
    filter: "brightness(0.5) contrast(1.16) saturate(0.92) sepia(0.12) hue-rotate(-6deg)",
    vignette: 0.62,
    palette: ["#ffcf8a"],
    multicolor: false,
  },
  "warm-white-premium": {
    key: "warm-white-premium",
    label: "Warm White Premium",
    filter: "brightness(0.58) contrast(1.08) saturate(1.0) sepia(0.08)",
    vignette: 0.5,
    palette: ["#ffe2b0"],
    multicolor: false,
  },
  "smart-rgb": {
    key: "smart-rgb",
    label: "Smart RGB",
    filter: "brightness(0.45) contrast(1.22) saturate(1.25)",
    vignette: 0.66,
    palette: ["#5b8cff", "#9b5bff", "#39d0d8", "#ff5bb0", "#5bffa6"],
    multicolor: true,
  },
  "holiday-ready": {
    key: "holiday-ready",
    label: "Holiday Ready",
    filter: "brightness(0.5) contrast(1.12) saturate(1.1)",
    vignette: 0.58,
    palette: ["#ffd9a0", "#ff5b5b", "#5bff86", "#ffd24a"],
    multicolor: true,
  },
};

export function glowColor(spec: RenderSpec, index: number): string {
  if (!spec.multicolor) return spec.palette[0];
  return spec.palette[index % spec.palette.length];
}
