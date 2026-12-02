"use client";

import {
  RENDER_SPECS,
  LIGHT_LAYOUT,
  glowColor,
  type RenderSpec,
} from "@/lib/design/render-specs";

/**
 * A self-contained lighting-scene preview for one design direction. Renders the
 * deterministic night-relighting simulation (palette glows + dusk vignette) so a
 * direction card always looks like a designed concept, whether or not the
 * customer uploaded a photo. With a photo it relights that photo; without one it
 * paints a stylised dusk backdrop and lights it the same way.
 */
export default function DirectionPreview({
  directionKey,
  photoUrl,
}: {
  directionKey: string;
  photoUrl?: string | null;
}) {
  const spec: RenderSpec = RENDER_SPECS[directionKey] ?? RENDER_SPECS["luxury-modern"];

  return (
    <div className="absolute inset-0">
      {/* Base, the customer's relit photo, or a stylised dusk scene */}
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: spec.filter }}
          draggable={false}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg,#1a140b 0%,#241a0f 36%,#160f0a 58%,#0a0805 100%)",
          }}
        >
          {/* Horizon / façade line */}
          <span
            className="absolute left-0 right-0"
            style={{ top: "46%", height: "1px", background: "rgba(255,221,163,0.10)" }}
          />
          {/* Foreground ground falloff */}
          <span
            className="absolute inset-x-0 bottom-0 h-1/3"
            style={{ background: "linear-gradient(180deg, transparent, rgba(0,0,0,0.45))" }}
          />
        </div>
      )}

      {/* Layered light glows */}
      {LIGHT_LAYOUT.map((g, i) => {
        const color = glowColor(spec, i);
        return (
          <span
            key={i}
            className="pointer-events-none absolute"
            style={{
              left: `${g.x}%`,
              top: `${g.y}%`,
              width: `${g.r / 10}%`,
              aspectRatio: "1",
              transform: "translate(-50%, -50%)",
              background: `radial-gradient(circle, ${color}d9 0%, ${color}66 34%, transparent 70%)`,
              mixBlendMode: "screen",
              filter: "blur(1.5px)",
            }}
          />
        );
      })}

      {/* Dusk vignette */}
      <span
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 50% 42%, transparent 35%, rgba(6,5,3,${spec.vignette}) 100%)`,
        }}
      />
    </div>
  );
}
