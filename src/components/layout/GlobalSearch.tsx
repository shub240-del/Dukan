"use client";

/**
 * Command palette (spec §37). Searches orders, customers, catalogue items and
 * calls across the active shop. Opens with "/" or the toolbar button.
 */

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ClipboardList, User, BookOpen, PhoneCall } from "lucide-react";
import {
  useActiveCatalogue,
  useShopOrders,
  useShopCalls,
  useDemoStore,
} from "@/stores/demo-store";
import { formatPaise } from "@/lib/money";
import { normalizeText } from "@/lib/search";

interface Hit {
  id: string;
  kind: "order" | "customer" | "item" | "call";
  title: string;
  subtitle: string;
  href: string;
}

const ICONS = {
  order: ClipboardList,
  customer: User,
  item: BookOpen,
  call: PhoneCall,
} as const;

/**
 * The palette resets by remounting (see the `key` in GlobalSearch below)
 * rather than by clearing state in an effect, which would cascade renders.
 */
function SearchPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const router = useRouter();

  const orders = useShopOrders();
  const calls = useShopCalls();
  const catalogue = useActiveCatalogue();
  const customers = useDemoStore((s) => s.customers);
  const activeShopId = useDemoStore((s) => s.activeShopId);

  // "/" opens the palette, unless the user is typing in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        onOpenChange(true);
      }
      if (e.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onOpenChange]);

  const hits = useMemo<Hit[]>(() => {
    const q = normalizeText(query);
    if (!q) return [];

    const results: Hit[] = [];

    for (const o of orders) {
      if (
        normalizeText(o.orderId).includes(q) ||
        normalizeText(o.customerName).includes(q)
      ) {
        results.push({
          id: o.orderId,
          kind: "order",
          title: o.orderId,
          subtitle: `${o.customerName} · ${formatPaise(o.totalPaise)} · ${o.status}`,
          href: `/app/orders/${o.orderId}`,
        });
      }
    }

    for (const c of customers.filter((c) => c.shopId === activeShopId)) {
      if (normalizeText(c.name).includes(q)) {
        results.push({
          id: c.customerId,
          kind: "customer",
          title: c.name,
          subtitle: "Customer",
          href: `/app/customers`,
        });
      }
    }

    for (const i of catalogue) {
      if (
        normalizeText(i.name).includes(q) ||
        i.aliases.some((a) => normalizeText(a).includes(q))
      ) {
        results.push({
          id: i.itemId,
          kind: "item",
          title: i.name,
          subtitle: `${formatPaise(i.pricePaise)} / ${i.unit}${i.inStock ? "" : " · out of stock"}`,
          href: `/app/catalogue`,
        });
      }
    }

    for (const c of calls) {
      if (normalizeText(c.callId).includes(q)) {
        results.push({
          id: c.callId,
          kind: "call",
          title: c.callId,
          subtitle: c.outcome.replace(/_/g, " "),
          href: `/app/calls`,
        });
      }
    }

    return results.slice(0, 10);
  }, [query, orders, customers, catalogue, calls, activeShopId]);

  function go(hit: Hit) {
    router.push(hit.href);
    onOpenChange(false);
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 z-[60] bg-[color:var(--color-forest-900)]/40 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.16 }}
            className="fixed left-1/2 top-24 z-[61] w-[min(92vw,34rem)] -translate-x-1/2 overflow-hidden rounded-xl border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] shadow-2xl"
          >
            <div className="flex items-center gap-2.5 border-b border-[color:var(--color-sand-300)] px-4">
              <Search className="h-4 w-4 shrink-0 text-[color:var(--color-ink-500)]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setCursor(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setCursor((c) => Math.min(c + 1, hits.length - 1));
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setCursor((c) => Math.max(c - 1, 0));
                  }
                  if (e.key === "Enter" && hits[cursor]) go(hits[cursor]);
                }}
                placeholder="Search orders, customers, menu items, calls…"
                className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-[color:var(--color-ink-500)]/60"
              />
            </div>

            <ul className="max-h-80 overflow-y-auto">
              {query && hits.length === 0 && (
                <li className="px-4 py-6 text-center text-sm text-[color:var(--color-ink-500)]">
                  Nothing matched &ldquo;{query}&rdquo; in this shop.
                </li>
              )}
              {!query && (
                <li className="px-4 py-6 text-center text-sm text-[color:var(--color-ink-500)]">
                  Type an order number, a customer, or a sweet.
                </li>
              )}
              {hits.map((h, i) => {
                const Icon = ICONS[h.kind];
                return (
                  <li key={`${h.kind}-${h.id}`}>
                    <button
                      onMouseEnter={() => setCursor(i)}
                      onClick={() => go(h)}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                        i === cursor ? "bg-[color:var(--color-sand-200)]" : ""
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[color:var(--color-ink-500)]" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {h.title}
                        </span>
                        <span className="block truncate text-xs text-[color:var(--color-ink-500)]">
                          {h.subtitle}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function GlobalSearch(props: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  // Remounting on each open gives a clean query and cursor for free.
  return <SearchPalette key={props.open ? "open" : "closed"} {...props} />;
}
