"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutGrid,
  PhoneCall,
  ClipboardList,
  BookOpen,
  Mic,
  Users,
  MessageSquare,
  BarChart3,
  Plug,
  Settings,
  ChevronsUpDown,
} from "lucide-react";
import { useState } from "react";
import { DukaanLineWordmark } from "@/components/brand/Logo";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/utils/cn";
import {
  useDemoStore,
  useActiveShop,
  useShopOrders,
  useShopMessages,
} from "@/stores/demo-store";

const NAV = [
  { href: "/app", label: "Overview", icon: LayoutGrid },
  { href: "/app/calls", label: "Live Calls", icon: PhoneCall },
  { href: "/app/orders", label: "Orders", icon: ClipboardList },
  { href: "/app/catalogue", label: "Catalogue", icon: BookOpen },
  { href: "/app/voice-agent", label: "Voice Agent", icon: Mic },
  { href: "/app/customers", label: "Customers", icon: Users },
  { href: "/app/messages", label: "Messages", icon: MessageSquare },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/app/integrations", label: "Integrations", icon: Plug },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

function ShopSwitcher() {
  const [open, setOpen] = useState(false);
  const shops = useDemoStore((s) => s.shops);
  const activeId = useDemoStore((s) => s.activeShopId);
  const setActiveShop = useDemoStore((s) => s.setActiveShop);
  const shop = useActiveShop();

  return (
    <div className="relative mx-3">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-100)] px-3 py-2.5 text-left transition-colors hover:bg-[color:var(--color-sand-200)]"
      >
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold leading-tight">
            {shop.name}
          </span>
          <span className="block truncate text-xs text-[color:var(--color-ink-500)]">
            {shop.locality}, {shop.city}
          </span>
        </span>
        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[color:var(--color-ink-500)]" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
            className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] shadow-lg"
          >
            {shops.map((s) => (
              <li key={s.shopId}>
                <button
                  role="option"
                  aria-selected={s.shopId === activeId}
                  onClick={() => {
                    setActiveShop(s.shopId);
                    setOpen(false);
                  }}
                  className={cn(
                    "block w-full px-3 py-2 text-left text-sm transition-colors hover:bg-[color:var(--color-sand-200)]",
                    s.shopId === activeId &&
                      "bg-[color:var(--color-sand-200)] font-semibold",
                  )}
                >
                  {s.name}
                  <span className="block text-xs text-[color:var(--color-ink-500)]">
                    {s.locality}
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        </>
      )}
    </div>
  );
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const orders = useShopOrders();
  const messages = useShopMessages();

  const awaiting = orders.filter((o) => o.status === "new").length;
  const unreadMessages = messages.filter(
    (m) => m.recipientType === "owner" && m.status === "simulated",
  ).length;

  const badges: Record<string, number> = {
    "/app/orders": awaiting,
    "/app/messages": unreadMessages,
  };

  return (
    <ul className="space-y-0.5">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/app" ? pathname === "/app" : pathname.startsWith(href);
        const badge = badges[href];

        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              className={cn(
                "relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "font-medium text-[color:var(--color-sand-50)]"
                  : "text-[color:var(--color-ink-500)] hover:bg-[color:var(--color-sand-200)] hover:text-[color:var(--color-ink-900)]",
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 -z-10 rounded-lg bg-[color:var(--color-forest-800)]"
                  transition={{ type: "spring", stiffness: 400, damping: 34 }}
                />
              )}
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="flex-1">{label}</span>
              {badge > 0 && (
                <span className="tabular rounded-full bg-[color:var(--color-saffron-500)] px-1.5 text-[11px] font-semibold text-white">
                  {badge}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Sidebar() {
  const shop = useActiveShop();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)] lg:flex">
      <div className="px-4 py-4">
        <Link href="/">
          <DukaanLineWordmark size={26} />
        </Link>
      </div>

      <ShopSwitcher />

      <nav className="mt-4 flex-1 px-3">
        <SidebarNav />
      </nav>

      <div className="border-t border-[color:var(--color-sand-300)] p-3">
        <StatusBadge tone="warn" className="w-full justify-center">
          Demo Mode
        </StatusBadge>
        <div className="mt-3 flex items-center gap-2.5 px-1">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[color:var(--color-forest-800)] text-xs font-semibold text-[color:var(--color-sand-50)]">
            {shop.ownerName
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)}
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-medium">{shop.ownerName}</p>
            <p className="text-xs text-[color:var(--color-ink-500)]">
              Shop Owner
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
