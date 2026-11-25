"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
} from "lucide-react";
import { DukaanLineWordmark } from "@/components/brand/Logo";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/utils/cn";

const NAV = [
  { href: "/app", label: "Overview", icon: LayoutGrid, ready: true },
  { href: "/app/calls", label: "Live Calls", icon: PhoneCall, ready: false },
  { href: "/app/orders", label: "Orders", icon: ClipboardList, ready: false },
  { href: "/app/catalogue", label: "Catalogue", icon: BookOpen, ready: false },
  { href: "/app/voice-agent", label: "Voice Agent", icon: Mic, ready: false },
  { href: "/app/customers", label: "Customers", icon: Users, ready: false },
  { href: "/app/messages", label: "Messages", icon: MessageSquare, ready: false },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3, ready: false },
  { href: "/app/integrations", label: "Integrations", icon: Plug, ready: false },
  { href: "/app/settings", label: "Settings", icon: Settings, ready: false },
];

export function Sidebar({ awaiting }: { awaiting: number }) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)] lg:flex">
      <div className="px-4 py-4">
        <Link href="/">
          <DukaanLineWordmark size={26} />
        </Link>
      </div>

      <div className="mx-3 rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-100)] px-3 py-2.5">
        <p className="text-sm font-semibold leading-tight">
          Sri Krishna Sweets
        </p>
        <p className="text-xs text-[color:var(--color-ink-500)]">
          T. Nagar, Chennai
        </p>
      </div>

      <nav className="mt-4 flex-1 px-3">
        <ul className="space-y-0.5">
          {NAV.map(({ href, label, icon: Icon, ready }) => {
            const active = pathname === href;
            const content = (
              <>
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                <span className="flex-1">{label}</span>
                {label === "Orders" && awaiting > 0 && (
                  <span className="tabular rounded-full bg-[color:var(--color-saffron-500)] px-1.5 text-[11px] font-semibold text-white">
                    {awaiting}
                  </span>
                )}
                {!ready && (
                  <span className="text-[10px] uppercase tracking-wide text-[color:var(--color-ink-500)]/60">
                    soon
                  </span>
                )}
              </>
            );

            const className = cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-[color:var(--color-forest-800)] font-medium text-[color:var(--color-sand-50)]"
                : ready
                  ? "text-[color:var(--color-ink-500)] hover:bg-[color:var(--color-sand-200)] hover:text-[color:var(--color-ink-900)]"
                  : "cursor-not-allowed text-[color:var(--color-ink-500)]/45",
            );

            return (
              <li key={href}>
                {ready ? (
                  <Link href={href} className={className}>
                    {content}
                  </Link>
                ) : (
                  // Not a dead link pretending to work — disabled and labelled.
                  <span
                    className={className}
                    aria-disabled
                    title="Scheduled for a later phase"
                  >
                    {content}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-[color:var(--color-sand-300)] p-3">
        <StatusBadge tone="warn" className="w-full justify-center">
          Demo Mode
        </StatusBadge>
        <div className="mt-3 flex items-center gap-2.5 px-1">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-[color:var(--color-forest-800)] text-xs font-semibold text-[color:var(--color-sand-50)]">
            RK
          </div>
          <div className="leading-tight">
            <p className="text-sm font-medium">Ramesh Kumar</p>
            <p className="text-xs text-[color:var(--color-ink-500)]">
              Shop Owner
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
