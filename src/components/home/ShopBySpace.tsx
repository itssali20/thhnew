import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { getActiveSpaces } from "@/lib/taxonomy";

// Curated editorial imagery per space slug — each space gets its own distinct
// shot. A brand-new admin-created space without a curated image yet falls back
// to a generic hero rather than repeating another space's photo.
const IMAGES: Record<string, string> = {
  // Outdoor spaces
  patio:             "/house2.png",                            // modern pool home terrace at dusk
  garden:            "/products/landscape-path-light/1.jpg",   // path light in garden
  "pool-area":       "/pool.png",                              // rock waterfall pool at night
  driveway:          "/scenes/modern-home-dusk.jpg",           // modern home exterior at dusk
  walkway:           "/scenes/entryway.jpg",                   // lit walkway to entry
  entryway:          "/products/framed-bubble-glass-wall-sconce/hero.jpg", // framed lantern sconce
  "outdoor-kitchen": "/house.png",                             // dark-board exterior
  backyard:          "/products/landscape-spot-light-12w/1.jpg", // landscape spot in backyard
  // Indoor spaces
  "living-room":     "/living-room.webp",
  kitchen:           "/kitchen.webp",
  "dining-room":     "/dining-room.webp",
  "kitchen-island":  "/kitchen-island.webp",
  bedroom:           "/img1.png",                              // soft accent-light wash on a wall
  hallway:           "/hallway.webp",
};
const FALLBACK_IMAGE = "/showroom.png";

// This section's copy ("...every corner of your outdoor living space") is
// outdoor-only, so the indoor room cards are hidden here even though the
// underlying Space records stay active for nav/footer/collections filtering.
const HOMEPAGE_EXCLUDED_SLUGS = new Set([
  "kitchen",
  "kitchen-island",
  "dining-room",
  "living-room",
  "bedroom",
  "hallway",
]);

export default async function ShopBySpace() {
  const spaces = (await getActiveSpaces()).filter((s) => !HOMEPAGE_EXCLUDED_SLUGS.has(s.slug));

  return (
    <section className="bg-night py-14 lg:py-20 px-6 lg:px-12">
      <div className="max-w-[1500px] mx-auto">
        <Reveal>
          <div className="text-center mb-10 lg:mb-12">
            <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-ink mb-5">
              Designed Around You
            </p>
            <h2 className="font-serif text-4xl lg:text-[52px] font-light text-white leading-[1.05] tracking-tight">
              Shop by Space
            </h2>
            <p className="text-[15.5px] lg:text-base font-normal text-[#BAA994] leading-[1.8] max-w-xl mx-auto mt-6">
              From intimate garden paths to grand entryways, discover lighting designed for every corner of your outdoor living space.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 lg:gap-5">
          {spaces.map((space, i) => (
            <Reveal key={space.slug} delay={(i % 4) * 80}>
              <Link href={space.href} className="group block relative aspect-[5/4] overflow-hidden bg-night-soft">
                <Image
                  src={IMAGES[space.slug] ?? FALLBACK_IMAGE}
                  alt={space.name}
                  fill
                  className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-110"
                  sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
                <div className="absolute inset-0 bg-night/45 group-hover:bg-night/25 transition-colors duration-500" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-serif text-[20px] lg:text-[24px] font-light text-warm-white group-hover:text-gold-soft transition-colors duration-300 group-hover:tracking-wide">
                    {space.name}
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
