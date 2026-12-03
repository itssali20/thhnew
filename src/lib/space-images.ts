/** Editorial photo per Shop-by-Space slug, used for previews until spaces carry their own imagery. */
const SPACE_IMAGES: Record<string, string> = {
  patio: "/housee.png",
  garden: "/water.png",
  "pool-area": "/pool.png",
  driveway: "/enhancedhouse2.png",
  walkway: "/pexels-pixabay-221288.jpg",
  entryway: "/scenes/entryway.jpg",
  "outdoor-kitchen": "/housee.png",
  backyard: "/water.png",
  "kitchen-island": "/kitchen-island.webp",
  "dining-room": "/dining-room.webp",
};

const GENERIC_SPACE_IMAGE = "/house.png";

export function resolveSpaceImage(slug: string): string {
  return SPACE_IMAGES[slug] ?? GENERIC_SPACE_IMAGE;
}
