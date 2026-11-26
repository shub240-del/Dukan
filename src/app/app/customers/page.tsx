"use client";

/**
 * Customers (spec §65).
 *
 * Deliberately shallow. The spec says not to build intrusive profiles, so
 * this holds only what the shop needs to serve a repeat caller: what they
 * ordered, how often, and which language they speak.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Repeat } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatPaise, sumPaise } from "@/lib/money";
import { normalizeText } from "@/lib/search";
import { maskPhone } from "@/data/demo-shops";
import { useShopOrders, useShopSettings } from "@/stores/demo-store";
import { format } from "date-fns";
import { RelativeTime } from "@/components/ui/Time";
import type { Order } from "@/types";

interface CustomerRow {
  phone: string;
  name: string;
  language: string;
  orders: Order[];
  totalAcceptedPaise: number;
  lastOrderAt: string;
}

export default function CustomersPage() {
  const orders = useShopOrders();
  const settings = useShopSettings();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CustomerRow | null>(null);

  // Customers are derived from orders rather than stored separately, so the
  // list cannot drift from what actually happened.
  const rows = useMemo<CustomerRow[]>(() => {
    const byPhone = new Map<string, CustomerRow>();

    for (const o of orders) {
      const existing = byPhone.get(o.callerPhone);
      if (existing) {
        existing.orders.push(o);
        if (o.createdAt > existing.lastOrderAt) existing.lastOrderAt = o.createdAt;
      } else {
        byPhone.set(o.callerPhone, {
          phone: o.callerPhone,
          name: o.customerName,
          language: o.language,
          orders: [o],
          totalAcceptedPaise: 0,
          lastOrderAt: o.createdAt,
        });
      }
    }

    for (const row of byPhone.values()) {
      row.totalAcceptedPaise = sumPaise(
        row.orders
          .filter((o) => o.status === "accepted" || o.status === "done")
          .map((o) => o.totalPaise),
      );
      row.orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    return [...byPhone.values()].sort((a, b) =>
      b.lastOrderAt.localeCompare(a.lastOrderAt),
    );
  }, [orders]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return rows;
    return rows.filter(
      (r) => normalizeText(r.name).includes(q) || r.phone.includes(query),
    );
  }, [rows, query]);

  const repeats = rows.filter((r) => r.orders.length > 1).length;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title="Customers"
        subtitle="Built from orders, not from tracking. Only what the shop needs to serve a repeat caller."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Customers", value: String(rows.length) },
          { label: "Repeat callers", value: String(repeats) },
          {
            label: "Accepted value",
            value: formatPaise(
              sumPaise(rows.map((r) => r.totalAcceptedPaise)),
            ),
          },
        ].map((m) => (
          <Card key={m.label} className="p-4">
            <p className="text-sm text-[color:var(--color-ink-500)]">{m.label}</p>
            <p className="tabular mt-1 text-xl font-bold">{m.value}</p>
          </Card>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--color-ink-500)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or number…"
          className="w-full rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-[color:var(--color-forest-500)]"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No customers yet"
          body="A customer record appears the first time someone places an order through the line."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b border-[color:var(--color-sand-300)] text-left text-xs uppercase tracking-wide text-[color:var(--color-ink-500)]">
                  <th className="px-4 py-2.5 font-medium">Customer</th>
                  <th className="px-3 py-2.5 font-medium">Language</th>
                  <th className="px-3 py-2.5 text-right font-medium">Orders</th>
                  <th className="px-3 py-2.5 text-right font-medium">
                    Accepted value
                  </th>
                  <th className="px-4 py-2.5 font-medium">Last order</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr
                    key={r.phone}
                    onClick={() => setSelected(r)}
                    className="cursor-pointer border-b border-[color:var(--color-sand-200)] transition-colors last:border-0 hover:bg-[color:var(--color-sand-100)]"
                  >
                    <td className="px-4 py-3">
                      <span className="font-medium">{r.name}</span>
                      {r.orders.length > 1 && (
                        <StatusBadge tone="ok" className="ml-2">
                          <Repeat className="h-3 w-3" />
                          Repeat
                        </StatusBadge>
                      )}
                      <span className="tabular block text-xs text-[color:var(--color-ink-500)]">
                        {settings.maskPhoneNumbers ? maskPhone(r.phone) : r.phone}
                      </span>
                    </td>
                    <td className="px-3 py-3 uppercase text-[color:var(--color-ink-500)]">
                      {r.language}
                    </td>
                    <td className="tabular px-3 py-3 text-right">
                      {r.orders.length}
                    </td>
                    <td className="tabular px-3 py-3 text-right font-medium">
                      {formatPaise(r.totalAcceptedPaise)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[color:var(--color-ink-500)]">
                      <RelativeTime value={r.lastOrderAt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Customer"}
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-[color:var(--color-ink-500)]">Phone</p>
                <p className="tabular font-medium">{maskPhone(selected.phone)}</p>
              </div>
              <div>
                <p className="text-xs text-[color:var(--color-ink-500)]">
                  Preferred language
                </p>
                <p className="font-medium uppercase">{selected.language}</p>
              </div>
            </div>

            <section>
              <h3 className="text-sm font-semibold">Order history</h3>
              <ul className="mt-2 space-y-2">
                {selected.orders.map((o) => (
                  <li key={o.orderId}>
                    <Link
                      href={`/app/orders/${o.orderId}`}
                      onClick={() => setSelected(null)}
                      className="block rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] p-3 transition-colors hover:bg-[color:var(--color-sand-200)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular text-sm font-medium">
                          {o.orderId}
                        </span>
                        <span className="tabular text-sm font-semibold">
                          {formatPaise(o.totalPaise)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
                        {format(new Date(o.createdAt), "d MMM, h:mm a")} ·{" "}
                        {o.items.map((i) => i.itemName).join(", ")}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <Card className="bg-[color:var(--color-sand-50)] p-3.5">
              <p className="text-xs leading-relaxed">
                A repeat order is never copied blindly. Every item is
                revalidated against today&apos;s menu at today&apos;s price,
                and the caller confirms the new total before it is placed.
              </p>
            </Card>
          </div>
        )}
      </Drawer>
    </div>
  );
}
