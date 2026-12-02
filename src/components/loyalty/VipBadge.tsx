import type { VipTier } from "@prisma/client";
import { TIER_META } from "@/lib/loyalty-constants";

/**
 * The membership status badge, shown in the account, rewards dashboard,
 * checkout, and order confirmation. Each tier carries its own metal treatment
 * (Silver → Gold → Premium Gold → Black & Gold) for instant VIP recognition.
 */

type Size = "sm" | "md" | "lg";

const STYLES: Record<
  VipTier,
  { background: string; border: string; color: string; crest: string; shadow: string }
> = {
  MEMBER: {
    background: "linear-gradient(135deg,#f4f4f2 0%,#d9d9d6 45%,#bcbcb8 100%)",
    border: "#c9c9c4",
    color: "#3a3a36",
    crest: "#7c7c76",
    shadow: "0 2px 10px rgba(120,120,120,0.22)",
  },
  PREFERRED: {
    background: "linear-gradient(135deg,#f3dca0 0%,#d9b25e 48%,#b6873a 100%)",
    border: "#cda35e",
    color: "#4a3413",
    crest: "#7a5520",
    shadow: "0 2px 12px rgba(184,147,90,0.32)",
  },
  ELITE: {
    background: "linear-gradient(135deg,#f7e7b0 0%,#e6c66e 40%,#c79a3c 75%,#a87a28 100%)",
    border: "#c79a3c",
    color: "#473109",
    crest: "#7c5717",
    shadow: "0 3px 16px rgba(199,154,60,0.4)",
  },
  BLACK_ELITE: {
    background: "linear-gradient(135deg,#1c1814 0%,#0c0a07 55%,#1a140d 100%)",
    border: "#b8935a",
    color: "#e9cd92",
    crest: "#cbaa72",
    shadow: "0 3px 18px rgba(12,10,7,0.5)",
  },
};

const SIZES: Record<Size, { pad: string; text: string; crest: number; gap: string }> = {
  sm: { pad: "px-2.5 py-1", text: "text-[10px]", crest: 10, gap: "gap-1.5" },
  md: { pad: "px-3.5 py-1.5", text: "text-[11px]", crest: 13, gap: "gap-2" },
  lg: { pad: "px-5 py-2.5", text: "text-[13px]", crest: 16, gap: "gap-2.5" },
};

function Crest({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2 14.6 8.2 21 9l-4.8 4.5L17.4 20 12 16.7 6.6 20l1.2-6.5L3 9l6.4-.8L12 2Z"
        fill={color}
      />
    </svg>
  );
}

export default function VipBadge({
  tier,
  size = "md",
  showMetal = true,
  className = "",
}: {
  tier: VipTier;
  size?: Size;
  showMetal?: boolean;
  className?: string;
}) {
  const meta = TIER_META[tier];
  const s = STYLES[tier];
  const z = SIZES[size];

  return (
    <span
      className={`inline-flex items-center ${z.gap} ${z.pad} rounded-full font-semibold tracking-[0.16em] uppercase ${z.text} ${className}`}
      style={{
        background: s.background,
        border: `1px solid ${s.border}`,
        color: s.color,
        boxShadow: s.shadow,
      }}
    >
      <Crest size={z.crest} color={s.crest} />
      <span>{meta.label}</span>
      {showMetal && (
        <span className="opacity-60 font-medium tracking-[0.12em]">· {meta.badge}</span>
      )}
    </span>
  );
}
