import { cn } from "@/lib/utils/cn";

type Tone = "ok" | "warn" | "err" | "neutral" | "active";

const TONES: Record<Tone, string> = {
  ok: "bg-[color:var(--color-forest-500)]/12 text-[color:var(--color-forest-600)] ring-[color:var(--color-forest-500)]/25",
  warn: "bg-[color:var(--color-warn)]/12 text-[color:var(--color-warn)] ring-[color:var(--color-warn)]/30",
  err: "bg-[color:var(--color-err)]/10 text-[color:var(--color-err)] ring-[color:var(--color-err)]/25",
  active: "bg-[color:var(--color-saffron-500)]/14 text-[color:var(--color-saffron-600)] ring-[color:var(--color-saffron-500)]/30",
  neutral: "bg-[color:var(--color-sand-200)] text-[color:var(--color-ink-500)] ring-[color:var(--color-sand-300)]",
};

/**
 * Status chip. Carries a text label always — never colour alone (spec §12,
 * §84), because a red dot means nothing to a colour-blind owner at a glance.
 */
export function StatusBadge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1",
        "text-xs font-medium ring-1 ring-inset whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
