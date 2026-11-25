/**
 * DukaanLine brand mark (spec §14).
 *
 * Concept: a shop awning over a voice waveform that resolves into a
 * confirmation tick — the shop, the speaking, and the captured order in one
 * shape. No brain, no robot, no sparkles.
 */

interface MarkProps {
  size?: number;
  className?: string;
}

export function DukaanLineMark({ size = 32, className }: MarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      role="img"
      aria-label="DukaanLine"
    >
      <rect width="32" height="32" rx="8" fill="var(--color-forest-800)" />
      {/* Shop awning */}
      <path
        d="M6 11.5 8.2 7.5h15.6L26 11.5H6Z"
        fill="var(--color-saffron-500)"
      />
      {/* Voice waveform, rising left to right */}
      <g
        stroke="var(--color-sand-100)"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <path d="M9.5 19.5v2" />
        <path d="M12.5 17.5v6" />
        <path d="M15.5 15v10" />
      </g>
      {/* Confirmation tick, the waveform's resolution */}
      <path
        d="m18.5 20.5 2.4 2.6 4.6-6"
        stroke="var(--color-saffron-400)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DukaanLineWordmark({
  size = 32,
  className = "",
}: MarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <DukaanLineMark size={size} />
      <span
        className="font-[family-name:var(--font-display,Manrope)] font-bold tracking-tight"
        style={{ fontSize: size * 0.56 }}
      >
        <span style={{ color: "var(--color-forest-800)" }}>Dukaan</span>
        <span style={{ color: "var(--color-saffron-500)" }}>Line</span>
      </span>
    </span>
  );
}
