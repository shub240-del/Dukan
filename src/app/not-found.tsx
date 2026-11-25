import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DukaanLineWordmark } from "@/components/brand/Logo";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 py-16">
      <Link href="/" aria-label="DukaanLine home" className="mb-8">
        <DukaanLineWordmark size={32} />
      </Link>

      <Card className="w-full max-w-md p-6 text-center">
        <StatusBadge tone="warn">404 · Not found</StatusBadge>
        <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
        <p className="mt-2 text-sm leading-relaxed text-[color:var(--color-ink-500)]">
          That route does not exist yet. You can head back to the landing page
          or open the shop owner dashboard.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-[color:var(--color-forest-800)] px-4 py-2 text-sm font-semibold text-[color:var(--color-sand-50)] transition-colors hover:bg-[color:var(--color-forest-600)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back home
          </Link>
          <Link
            href="/app"
            className="rounded-lg border border-[color:var(--color-sand-300)] px-4 py-2 text-sm font-semibold transition-colors hover:bg-[color:var(--color-sand-200)]"
          >
            Open Dashboard
          </Link>
        </div>
      </Card>
    </div>
  );
}
