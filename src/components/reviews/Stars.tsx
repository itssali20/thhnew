type StarsProps = {
  rating: number;
  size?: number;
  className?: string;
};

/** Read-only star display supporting fractional fills (e.g. 4.3). */
export default function Stars({ rating, size = 16, className = "" }: StarsProps) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${rating} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, rating - i));
        return <Star key={i} size={size} fill={fill} />;
      })}
    </span>
  );
}

function Star({ size, fill }: { size: number; fill: number }) {
  // Deterministic id keyed by fill, stars with the same fill safely share the
  // same gradient definition (no randomness, so it's pure across renders).
  const id = `star-fill-${Math.round(fill * 100)}`;
  const pct = `${fill * 100}%`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={id}>
          <stop offset={pct} stopColor="#b45309" />
          <stop offset={pct} stopColor="transparent" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.5l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.3l-5.8 3.05 1.1-6.46-4.69-4.58 6.49-.94L12 2.5z"
        fill={`url(#${id})`}
        stroke="#b45309"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}
