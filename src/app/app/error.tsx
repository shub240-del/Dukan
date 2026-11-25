"use client";

import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-md py-16">
      <Card className="p-6 text-center">
        <StatusBadge tone="err">Dashboard error</StatusBadge>
        <h1 className="mt-4 text-xl font-bold">Could not load dashboard</h1>
        <p className="mt-2 text-sm leading-relaxed text-[color:var(--color-ink-500)]">
          Something interrupted the dashboard render. Reload this view or head
          back to the landing page.
        </p>
        {error.digest && (
          <p className="mt-3 text-xs text-[color:var(--color-ink-500)]">
            Reference: <code className="tabular">{error.digest}</code>
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-[color:var(--color-forest-800)] px-4 py-2 text-sm font-semibold text-[color:var(--color-sand-50)] transition-colors hover:bg-[color:var(--color-forest-600)]"
          >
            Retry
          </button>
          <Link
            href="/"
            className="rounded-lg border border-[color:var(--color-sand-300)] px-4 py-2 text-sm font-semibold transition-colors hover:bg-[color:var(--color-sand-200)]"
          >
            Back home
          </Link>
        </div>
      </Card>
    </div>
  );
}
