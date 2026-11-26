import type { Metadata } from "next";
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/AppShell";

/**
 * The dashboard is never statically prerendered.
 *
 * Its data lives in the browser store and its navigation depends on the
 * current path, so there is no meaningful HTML to generate at build time —
 * only a shell that would be discarded on hydration.
 */
export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <AppShell>{children}</AppShell>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--color-sand-50)",
            border: "1px solid var(--color-sand-300)",
            color: "var(--color-ink-900)",
          },
        }}
      />
    </>
  );
}
