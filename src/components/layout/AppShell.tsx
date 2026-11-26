"use client";

import { Suspense } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";

/** Skeleton shown while a route's params resolve. */
function RouteFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-4" aria-busy="true">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-[color:var(--color-sand-200)]" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl bg-[color:var(--color-sand-200)]"
          />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-[color:var(--color-sand-200)]" />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="flex-1 px-4 py-6 sm:px-5">
          <Suspense fallback={<RouteFallback />}>{children}</Suspense>
        </main>
      </div>
    </div>
  );
}
