"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils/cn";

export interface TabDef {
  key: string;
  label: string;
  count?: number;
}

/** Tab strip with an animated underline that slides between tabs. */
export function Tabs({
  tabs,
  active,
  onChange,
  idPrefix = "tabs",
  className,
}: {
  tabs: TabDef[];
  active: string;
  onChange: (key: string) => void;
  idPrefix?: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "flex gap-1 overflow-x-auto border-b border-[color:var(--color-sand-300)]",
        className,
      )}
    >
      {tabs.map((t) => {
        const isActive = t.key === active;
        return (
          <button
            key={t.key}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(t.key)}
            className={cn(
              "relative whitespace-nowrap px-3 py-2 text-sm transition-colors",
              isActive
                ? "font-semibold text-[color:var(--color-ink-900)]"
                : "text-[color:var(--color-ink-500)] hover:text-[color:var(--color-ink-900)]",
            )}
          >
            {t.label}
            {typeof t.count === "number" && (
              <span className="tabular ml-1.5 rounded-full bg-[color:var(--color-sand-200)] px-1.5 py-0.5 text-[11px]">
                {t.count}
              </span>
            )}
            {isActive && (
              <motion.span
                layoutId={`${idPrefix}-underline`}
                className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-[color:var(--color-saffron-500)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
