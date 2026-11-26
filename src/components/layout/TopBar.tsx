"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Menu, RotateCcw, Search, X, Check } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { SidebarNav } from "@/components/layout/Sidebar";
import { DukaanLineWordmark } from "@/components/brand/Logo";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import {
  useActiveShop,
  useDemoStore,
  useShopNotifications,
} from "@/stores/demo-store";
import { RelativeTime } from "@/components/ui/Time";

const LABELS: Record<string, string> = {
  "/app": "Overview",
  "/app/calls": "Live Calls",
  "/app/orders": "Orders",
  "/app/catalogue": "Catalogue",
  "/app/voice-agent": "Voice Agent",
  "/app/customers": "Customers",
  "/app/messages": "Messages",
  "/app/analytics": "Analytics",
  "/app/integrations": "Integrations",
  "/app/settings": "Settings",
};

function Notifications() {
  const [open, setOpen] = useState(false);
  const notifications = useShopNotifications();
  const shop = useActiveShop();
  const markRead = useDemoStore((s) => s.markNotificationRead);
  const markAllRead = useDemoStore((s) => s.markAllNotificationsRead);

  const unread = notifications.filter((n) => !n.readAt);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unread.length ? `, ${unread.length} unread` : ""}`}
        className="relative rounded-lg p-2 text-[color:var(--color-ink-500)] transition-colors hover:bg-[color:var(--color-sand-200)] hover:text-[color:var(--color-ink-900)]"
      >
        <Bell className="h-4 w-4" />
        {unread.length > 0 && (
          <span className="tabular absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[color:var(--color-saffron-500)] px-1 text-[10px] font-bold text-white">
            {unread.length}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-[color:var(--color-sand-300)] px-4 py-2.5">
                <span className="text-sm font-semibold">Notifications</span>
                {unread.length > 0 && (
                  <button
                    onClick={() => markAllRead(shop.shopId)}
                    className="text-xs text-[color:var(--color-ink-500)] underline-offset-2 hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <ul className="max-h-80 overflow-y-auto">
                {notifications.length === 0 && (
                  <li className="px-4 py-6 text-center text-sm text-[color:var(--color-ink-500)]">
                    You&apos;re all caught up.
                  </li>
                )}
                {notifications.slice(0, 12).map((n) => (
                  <li
                    key={n.notificationId}
                    className="border-b border-[color:var(--color-sand-200)] last:border-0"
                  >
                    <Link
                      href={n.href ?? "/app"}
                      onClick={() => {
                        markRead(n.notificationId);
                        setOpen(false);
                      }}
                      className="block px-4 py-3 transition-colors hover:bg-[color:var(--color-sand-100)]"
                    >
                      <div className="flex items-start gap-2">
                        {!n.readAt && (
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--color-saffron-500)]" />
                        )}
                        <div className={n.readAt ? "pl-3.5" : ""}>
                          <p className="text-sm font-medium leading-snug">
                            {n.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[color:var(--color-ink-500)]">
                            {n.message}
                          </p>
                          <p className="mt-1 text-[11px] text-[color:var(--color-ink-500)]/70">
                            <RelativeTime value={n.createdAt} />
                          </p>
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function ResetDemo() {
  const [confirming, setConfirming] = useState(false);
  const reset = useDemoStore((s) => s.resetDemo);

  if (!confirming) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
        <RotateCcw className="h-3.5 w-3.5" />
        Reset demo
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        size="sm"
        variant="danger"
        onClick={() => {
          reset();
          setConfirming(false);
        }}
      >
        <Check className="h-3.5 w-3.5" />
        Confirm reset
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
        <X className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

export function TopBar() {
  const pathname = usePathname();
  const shop = useActiveShop();
  const [mobileNav, setMobileNav] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const label =
    LABELS[pathname] ??
    (pathname.startsWith("/app/orders/") ? "Order detail" : "Overview");

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)]/95 px-4 py-2.5 backdrop-blur">
        <div className="flex min-w-0 items-center gap-2">
          <button
            className="rounded-lg p-2 text-[color:var(--color-ink-500)] transition-colors hover:bg-[color:var(--color-sand-200)] lg:hidden"
            onClick={() => setMobileNav(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-2 text-sm text-[color:var(--color-ink-500)]"
          >
            <span className="truncate font-medium text-[color:var(--color-ink-900)]">
              {shop.name}
            </span>
            <span aria-hidden>/</span>
            <span className="truncate">{label}</span>
          </nav>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSearchOpen(true)}
            className="hidden items-center gap-2 rounded-lg border border-[color:var(--color-sand-300)] px-3 py-1.5 text-xs text-[color:var(--color-ink-500)] transition-colors hover:bg-[color:var(--color-sand-200)] sm:flex"
          >
            <Search className="h-3.5 w-3.5" />
            Search
            <kbd className="rounded border border-[color:var(--color-sand-300)] px-1 font-sans text-[10px]">
              /
            </kbd>
          </button>

          <StatusBadge tone="ok" className="hidden md:inline-flex">
            Shop open
          </StatusBadge>
          {/* Never an "AI Online" light — no provider is connected. */}
          <StatusBadge tone="warn">Voice: simulated</StatusBadge>

          <Notifications />
          <div className="hidden sm:block">
            <ResetDemo />
          </div>
        </div>
      </header>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />

      {/* Mobile navigation drawer */}
      <AnimatePresence>
        {mobileNav && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNav(false)}
              className="fixed inset-0 z-40 bg-[color:var(--color-forest-900)]/40 lg:hidden"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)] lg:hidden"
            >
              <div className="flex items-center justify-between px-4 py-4">
                <DukaanLineWordmark size={24} />
                <button
                  onClick={() => setMobileNav(false)}
                  aria-label="Close navigation"
                  className="rounded-lg p-1.5 text-[color:var(--color-ink-500)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3">
                <SidebarNav onNavigate={() => setMobileNav(false)} />
              </nav>
              <div className="border-t border-[color:var(--color-sand-300)] p-3">
                <ResetDemo />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
