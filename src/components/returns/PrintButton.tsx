"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="bg-black text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-6 py-3 rounded-lg hover:bg-neutral-800 transition-colors"
    >
      Print Label
    </button>
  );
}
