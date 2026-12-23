"use client";

import { useId } from "react";

function ChevronDown() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2">
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A native select styled as a pill; filled once a non-default option is chosen. */
export default function PillSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  const active = value !== options[0]?.value;
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-11 cursor-pointer appearance-none rounded-full pl-5 pr-10 text-[11px] font-semibold uppercase tracking-[0.14em] outline-none ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-gold-ink ${
          active ? "bg-ink text-warm-white ring-ink" : "bg-white text-ink ring-ink/12 hover:ring-ink/40"
        }`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-white text-ink">
            {o.label}
          </option>
        ))}
      </select>
      <span className={active ? "text-warm-white" : "text-ink"}>
        <ChevronDown />
      </span>
    </div>
  );
}
