"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Download, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusPill } from "@/components/orders/StatusPill";
import { OrderActions } from "@/components/orders/OrderActions";
import { formatPaise } from "@/lib/money";
import { normalizeText } from "@/lib/search";
import { maskPhone } from "@/data/demo-shops";
import { useShopOrders, useShopSettings } from "@/stores/demo-store";
import type { OrderStatus } from "@/types";
import { format } from "date-fns";

const TABS: Array<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "accepted", label: "Accepted" },
  { key: "callback", label: "Callback" },
  { key: "done", label: "Done" },
  { key: "cancelled", label: "Cancelled" },
];

export default function OrdersPage() {
  const orders = useShopOrders();
  const settings = useShopSettings();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length };
    for (const o of orders) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return orders.filter((o) => {
      if (tab !== "all" && o.status !== (tab as OrderStatus)) return false;
      if (type !== "all" && o.type !== type) return false;
      if (!q) return true;
      return (
        normalizeText(o.orderId).includes(q) ||
        normalizeText(o.customerName).includes(q) ||
        o.items.some((i) => normalizeText(i.itemName).includes(q))
      );
    });
  }, [orders, tab, type, query]);

  function exportCsv() {
    const header = [
      "order_id", "customer", "phone", "type", "status",
      "total_inr", "created_at", "items",
    ];
    const rows = filtered.map((o) => [
      o.orderId,
      o.customerName,
      settings.maskPhoneNumbers ? maskPhone(o.callerPhone) : o.callerPhone,
      o.type,
      o.status,
      (o.totalPaise / 100).toFixed(2),
      o.createdAt,
      o.items.map((i) => `${i.itemName} ${i.quantity}${i.unit}`).join("; "),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `dukaanline-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} orders`);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title="Orders"
        subtitle="Every captured order. Nothing reaches the customer until you accept it."
        actions={
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--color-ink-500)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order, customer or item…"
            className="w-full rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-[color:var(--color-forest-500)]"
          />
        </div>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] px-3 py-2 text-sm outline-none"
          aria-label="Filter by order type"
        >
          <option value="all">All types</option>
          <option value="pickup">Pickup</option>
          <option value="delivery">Delivery</option>
        </select>
      </div>

      <Tabs
        tabs={TABS.map((t) => ({ ...t, count: counts[t.key] ?? 0 }))}
        active={tab}
        onChange={setTab}
        idPrefix="orders"
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No orders match"
          body={
            query || type !== "all"
              ? "Try clearing the search or the type filter."
              : "New confirmed order requests will appear here. Run a call in the voice agent to create one."
          }
          action={
            <Link href="/app/voice-agent">
              <Button variant="accent" size="sm">Open voice agent</Button>
            </Link>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-[color:var(--color-sand-300)] text-left text-xs uppercase tracking-wide text-[color:var(--color-ink-500)]">
                  <th className="px-4 py-2.5 font-medium">Order</th>
                  <th className="px-3 py-2.5 font-medium">Customer</th>
                  <th className="px-3 py-2.5 font-medium">Items</th>
                  <th className="px-3 py-2.5 font-medium">Type</th>
                  <th className="px-3 py-2.5 text-right font-medium">Total</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr
                    key={o.orderId}
                    className="border-b border-[color:var(--color-sand-200)] transition-colors last:border-0 hover:bg-[color:var(--color-sand-100)]"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/app/orders/${o.orderId}`}
                        className="tabular font-medium underline-offset-2 hover:underline"
                      >
                        {o.orderId}
                      </Link>
                      <span className="block text-xs text-[color:var(--color-ink-500)]">
                        {format(new Date(o.createdAt), "d MMM, h:mm a")}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {o.customerName}
                      <span className="tabular block text-xs text-[color:var(--color-ink-500)]">
                        {settings.maskPhoneNumbers
                          ? maskPhone(o.callerPhone)
                          : o.callerPhone}
                      </span>
                    </td>
                    <td className="max-w-[200px] px-3 py-3 text-xs text-[color:var(--color-ink-500)]">
                      {o.items
                        .map((i) => `${i.itemName} ${i.quantity}${i.unit}`)
                        .join(", ")}
                    </td>
                    <td className="px-3 py-3 capitalize text-[color:var(--color-ink-500)]">
                      {o.type}
                    </td>
                    <td className="tabular px-3 py-3 text-right font-medium">
                      {formatPaise(o.totalPaise)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill status={o.status} />
                    </td>
                    <td className="px-4 py-3">
                      <OrderActions order={o} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
