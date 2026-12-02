/**
 * Products presented with the interactive WebGL "living light" viewer, the
 * same Three.js treatment as the homepage hero (parallax tilt, bloom, drifting
 * embers), applied to the fixture itself.
 *
 * `image` must be a transparent-cutout render (alpha channel), not a photo on
 * a white card: the viewer composites the fixture over a dark studio stage, so
 * an opaque background would render as a floating white rectangle. Every entry
 * below was verified to carry a real alpha channel.
 *
 * `glow` is the warm accent the fixture's lit surfaces are tinted and bloomed
 * toward, the emissive mask is derived from each image's own bright,
 * low-saturation regions (lenses, diffusers, glass), so no per-product
 * hand-placed light coordinates are needed.
 */
export type Product3DConfig = {
  image: string;
  glow: string;
};

const WARM = "#ffb347";
const RGB = "#ff9ad5";

export const PRODUCT_3D: Record<string, Product3DConfig> = {
  "bubble-glass-wall-sconce": {
    image: "/products/bubble-glass-wall-sconce/alt-1.png",
    glow: WARM,
  },
  "modern-linear-wall-light-rgbcw": {
    image: "/products/modern-linear-wall-light-rgbcw/alt-2.png",
    glow: RGB,
  },
  "tunable-led-cylinder-wall-sconce": {
    image: "/products/tunable-led-cylinder-wall-sconce/hero.png",
    glow: RGB,
  },
  "modern-wall-fixture-rgbcw": {
    image: "/products/modern-wall-fixture-rgbcw/alt-1.png",
    glow: RGB,
  },
  "landscape-path-light": {
    image: "/products/landscape-path-light/alt-1.png",
    glow: WARM,
  },
  "landscape-spot-light-12w": {
    image: "/products/landscape-spot-light-12w/alt-3.png",
    glow: WARM,
  },
  "landscape-lighting-kit": {
    image: "/products/landscape-lighting-kit/alt-1.png",
    glow: WARM,
  },
  "triangle-up-down-wall-lamp": {
    image: "/products/triangle-up-down-wall-lamp/alt-1.png",
    glow: WARM,
  },
  "8-inch-wall-light": {
    image: "/products/8-inch-wall-light/alt-1.png",
    glow: WARM,
  },
  "linear-wall-fixture": {
    image: "/products/linear-wall-fixture/alt-1.png",
    glow: WARM,
  },
};

export function get3DConfig(slug: string): Product3DConfig | undefined {
  return PRODUCT_3D[slug];
}

export const PRODUCT_3D_SLUGS = Object.keys(PRODUCT_3D);
