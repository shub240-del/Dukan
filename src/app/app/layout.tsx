import type { Metadata } from "next";
import Link from "next/link";
import { DukaanLineMark } from "@/components/brand/Logo";
import { Sidebar } from "@/components/layout/Sidebar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DEMO_ORDERS } from "@/data/demo-orders";

export const metadata: Metadata = {
  title: "Dashboard — Sri Krishna Sweets",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const awaiting = DEMO_ORDERS.filter(
    (o) => o.shopId === "shop-sweets" && o.status === "new",
  ).length;

  return (
    <div className="flex min-h-screen">
      <Sidebar awaiting={awaiting} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)] px-5 py-3">
          <div className="flex items-center gap-2.5 text-sm text-[color:var(--color-ink-500)]">
            <Link
              href="/"
              aria-label="DukaanLine home"
              className="inline-flex items-center lg:hidden"
            >
              <DukaanLineMark size={24} />
            </Link>
            <span className="font-medium text-[color:var(--color-ink-900)]">
              Sri Krishna Sweets
            </span>
            <span aria-hidden>/</span>
            <span>Overview</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="ok">Shop open</StatusBadge>
            {/* Not an "AI Online" light. The providers are not connected. */}
            <StatusBadge tone="warn">Voice: simulated</StatusBadge>
          </div>
        </header>

        <main className="flex-1 px-5 py-6">{children}</main>
      </div>
    </div>
  );
}
