import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { KITCHEN_BATH_SLUG } from "@/lib/kitchen-bath";
import type { NavCategory } from "@/lib/taxonomy";
import ShowroomHotspots, { type Hotspot } from "./ShowroomHotspots";

const KB_HREF = `/collections?category=${KITCHEN_BATH_SLUG}`;

const HOTSPOTS: Hotspot[] = [
  {
    id: "chandelier",
    x: 79,
    y: 10,
    kicker: "Indoor Lighting",
    title: "Statement Chandeliers",
    body: "Sculptural ring and crystal pendants to crown the room.",
    href: "/collections?category=indoor&sub=chandeliers",
  },
  {
    id: "faucet",
    x: 10,
    y: 56,
    kicker: "Kitchen & Bath",
    title: "Kitchen Faucets",
    body: "Pull-down faucets in brushed and matte finishes.",
    href: `${KB_HREF}&sub=kitchen-faucets`,
  },
  {
    id: "sink",
    x: 22,
    y: 74,
    kicker: "Kitchen & Bath",
    title: "Kitchen Sinks",
    body: "Undermount and workstation sinks built for daily use.",
    href: `${KB_HREF}&sub=kitchen-sinks`,
  },
];

export default function KitchenBathShowroom({ category }: { category: NavCategory | undefined }) {
  if (!category) return null;

  return (
    <section aria-labelledby="showroom-heading" className="bg-ivory px-5 py-20 text-ink sm:px-8 lg:px-14 lg:py-32">
      <div className="mx-auto max-w-360">
        <Reveal>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-8">
            <div>
              <p className="mb-5 text-[12px] font-semibold uppercase tracking-[0.42em] text-gold-ink">Virtual Showroom</p>
              <h2
                id="showroom-heading"
                className="font-serif text-[clamp(2.25rem,4.6vw,4.25rem)] font-normal leading-[1.04] tracking-[-0.015em]"
              >
                Step inside the kitchen.
              </h2>
            </div>
            <p className="max-w-110 text-[17px] leading-[1.8] text-ink-muted">
              Tap a point of light to shop what you see, or browse the full {category.name} collection below.
            </p>
          </div>
        </Reveal>

        <ShowroomHotspots
          image="/kitchen-bath/hero.jpg"
          alt="Luxury gallery kitchen with black marble counters, a pull-down faucet and a crystal ring chandelier"
          hotspots={HOTSPOTS}
        />

        {category.children.length > 0 && (
          <nav aria-label={`${category.name} categories`} className="flex flex-wrap gap-px bg-line-light">
            {category.children.map((c) => (
              <Link
                key={c.id}
                href={c.href}
                className="flex min-h-14 flex-[1_1_160px] items-center justify-center bg-ink px-4 text-center text-[12px] font-bold uppercase tracking-[0.16em] text-warm-white transition-colors duration-300 hover:bg-gold-bright hover:text-ink"
              >
                {c.name}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}
