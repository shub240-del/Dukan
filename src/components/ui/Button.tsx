"use client";

import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "accent" | "ghost" | "outline" | "danger";
type Size = "sm" | "md";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-[color:var(--color-forest-800)] text-[color:var(--color-sand-50)] hover:bg-[color:var(--color-forest-600)] active:scale-[0.98]",
  accent:
    "bg-[color:var(--color-saffron-500)] text-white hover:bg-[color:var(--color-saffron-600)] active:scale-[0.98]",
  outline:
    "border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] hover:bg-[color:var(--color-sand-200)] active:scale-[0.98]",
  ghost:
    "text-[color:var(--color-ink-500)] hover:bg-[color:var(--color-sand-200)] hover:text-[color:var(--color-ink-900)]",
  danger:
    "border border-[color:var(--color-err)]/30 text-[color:var(--color-err)] hover:bg-[color:var(--color-err)]/10 active:scale-[0.98]",
};

const SIZES: Record<Size, string> = {
  sm: "px-3 py-1.5 text-xs gap-1.5",
  md: "px-4 py-2 text-sm gap-2",
};

export function Button({
  variant = "outline",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-lg font-semibold",
        "transition-all duration-150 disabled:pointer-events-none disabled:opacity-45",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
