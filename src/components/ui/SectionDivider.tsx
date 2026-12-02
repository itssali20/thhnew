/**
 * Elegant shape divider placed between two sections of contrasting background.
 * Self-contained: the container is painted with the *previous* section's color
 * (`from`) and the SVG shape with the *next* section's color (`to`), so the
 * seam reads as one background sculpting into the other.
 *
 * Place it BETWEEN two sections:
 *   <section class="bg-night"> … </section>
 *   <SectionDivider from="night" to="ivory" variant="arch" />
 *   <section class="bg-ivory"> … </section>
 */

type DividerColor = "ivory" | "ivory-soft" | "night" | "night-soft" | "obsidian" | "white";
type DividerVariant = "curve" | "angle" | "arch";

const BG_CLASS: Record<DividerColor, string> = {
  ivory: "bg-ivory",
  "ivory-soft": "bg-ivory-soft",
  night: "bg-night",
  "night-soft": "bg-night-soft",
  obsidian: "bg-obsidian",
  white: "bg-white",
};

const TEXT_CLASS: Record<DividerColor, string> = {
  ivory: "text-ivory",
  "ivory-soft": "text-ivory-soft",
  night: "text-night",
  "night-soft": "text-night-soft",
  obsidian: "text-obsidian",
  white: "text-white",
};

export default function SectionDivider({
  from,
  to,
  variant = "curve",
  className = "",
}: {
  /** Background color of the section ABOVE the divider. */
  from: DividerColor;
  /** Background color of the section BELOW the divider (the SVG shape). */
  to: DividerColor;
  variant?: DividerVariant;
  className?: string;
}) {
  const paths: Record<DividerVariant, string> = {
    curve: "M0,40 C360,90 1080,-10 1440,40 L1440,100 L0,100 Z",
    angle: "M0,100 L1440,20 L1440,100 Z",
    arch: "M0,80 C480,8 960,8 1440,80 L1440,100 L0,100 Z",
  };

  return (
    <div
      aria-hidden="true"
      className={`relative w-full overflow-hidden leading-0 pointer-events-none ${BG_CLASS[from]} ${TEXT_CLASS[to]} ${className}`}
    >
      <svg
        viewBox="0 0 1440 100"
        preserveAspectRatio="none"
        className="block w-full h-11 sm:h-16 lg:h-21"
        fill="currentColor"
      >
        <path d={paths[variant]} />
      </svg>
    </div>
  );
}
