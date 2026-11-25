"use client";

import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 py-16">
      <Card className="w-full max-w-md p-6 text-center">
        <StatusBadge tone="err">Something went wrong</StatusBadge>
        <h1 className="mt-4 text-2xl font-bold">Unable to load this page</h1>
        <p className="mt-2 text-sm leading-relaxed text-[color:var(--color-ink-500)]">
          An unexpected error occurred while rendering this view. Please try
          again or return to the home page.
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
            Try again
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
