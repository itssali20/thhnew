import Image from "next/image";

const principles = [
  {
    number: "01",
    title: "The Subtractive Art",
    body: "We believe in the power of less. By stripping away visual noise and focusing on the core architectural intent, our fixtures disappear, allowing the geometry of the room to take center stage. This is lighting as a quiet whisper, not a shout.",
    image: "tth-principle-1",
  },
  {
    number: "02",
    title: "Architectural Integrity",
    body: "Integration is our obsession. Our designs are engineered to be recessed, hidden, or blended into the very fabric of the building. We work with architects to ensure that every lumen serves a purpose in the greater structural narrative.",
    image: "tth-principle-2",
  },
];

export default function PrinciplesSection() {
  return (
    <section className="bg-night-soft py-24 lg:py-32 px-6 lg:px-14">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
          {principles.map((principle) => (
            <div key={principle.number}>
              {/* Number + Heading inline */}
              <div className="flex items-baseline gap-5 mb-5">
                <span className="font-serif text-[40px] lg:text-[44px] font-light leading-none flex-shrink-0 text-warm-white/15">
                  {principle.number}
                </span>
                <h3 className="font-serif text-2xl lg:text-[28px] font-light text-warm-white leading-tight">
                  {principle.title}
                </h3>
              </div>

              {/* Divider */}
              <div className="h-px bg-hairline mb-7" />

              {/* Body */}
              <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] mb-8">
                {principle.body}
              </p>

              {/* Image */}
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image
                  src={`https://picsum.photos/seed/${principle.image}/900/506`}
                  alt={principle.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
