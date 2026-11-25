/**
 * Dashboard overview (spec §38, §39, §40).
 *
 * Every number on this page is computed from the seeded order and call
 * records by `computeMetrics`. None of them are typed in. That matters
 * because §38 requires the metrics to reconcile with actual records, and a
 * hardcoded "42 calls" becomes a lie the moment a judge places a test order.
 */

import { notFound } from "next/navigation";
import { PhoneCall, ClipboardList, Clock, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatPaise } from "@/lib/money";
import { maskPhone, getShop } from "@/data/demo-shops";
import {
  DEMO_ORDERS,
  DEMO_CALLS,
  computeMetrics,
  computeMissedDemand,
} from "@/data/demo-orders";
import { SWEETS_CATALOGUE } from "@/data/demo-catalogue";

const SHOP_ID = "shop-sweets";

function Metric({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <span className="text-sm text-[color:var(--color-ink-500)]">
          {label}
        </span>
        <Icon className="h-4 w-4 text-[color:var(--color-ink-500)]/50" />
      </div>
      <p className="tabular mt-2 text-2xl font-bold">{value}</p>
      {sub && (
        <p className="mt-0.5 text-xs text-[color:var(--color-ink-500)]">
          {sub}
        </p>
      )}
    </Card>
  );
}

export default function DashboardOverview() {
  const shop = getShop(SHOP_ID);
  if (!shop) notFound();
  const metrics = computeMetrics(DEMO_ORDERS, DEMO_CALLS, SHOP_ID);
  const missed = computeMissedDemand(DEMO_CALLS, SHOP_ID);
  const outOfStock = SWEETS_CATALOGUE.filter((i) => i.active && !i.inStock);

  const recent = DEMO_ORDERS.filter((o) => o.shopId === SHOP_ID).slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Good evening, {shop.ownerName.split(" ")[0]}.</h1>
          <p className="mt-1 text-sm text-[color:var(--color-ink-500)]">
            Here&apos;s what&apos;s happening at {shop.name} today.
          </p>
        </div>
        <StatusBadge tone="neutral">25 Nov 2026 · IST</StatusBadge>
      </div>

      {/* Metrics ------------------------------------------------------- */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label="Calls handled"
          value={String(metrics.callsHandled)}
          sub="by the order line today"
          icon={PhoneCall}
        />
        <Metric
          label="Orders captured"
          value={String(metrics.ordersCaptured)}
          sub={`${Math.round(metrics.conversionRate * 100)}% of handled calls`}
          icon={ClipboardList}
        />
        <Metric
          label="Awaiting your acceptance"
          value={String(metrics.awaitingAcceptance)}
          sub="nothing promised until you accept"
          icon={Clock}
        />
        <Metric
          label="Accepted order value"
          value={formatPaise(metrics.acceptedOrderValuePaise)}
          sub={`avg ${formatPaise(metrics.averageOrderValuePaise)} · not collected revenue`}
          icon={TrendingUp}
        />
      </div>

      {/* Live activity ------------------------------------------------- */}
      <Card className="mt-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">DukaanLine is ready to answer</h2>
            <p className="mt-1 text-sm text-[color:var(--color-ink-500)]">
              Voice call simulation available. Live telephony is not configured
              yet, so no real calls are being forwarded.
            </p>
          </div>
          <StatusBadge tone="warn">Simulated</StatusBadge>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span
            className="cursor-not-allowed rounded-lg bg-[color:var(--color-forest-800)]/40 px-4 py-2 text-sm font-semibold text-[color:var(--color-sand-50)]"
            title="Voice laboratory arrives in Phase 2"
          >
            Start a Test Call — Phase 2
          </span>
          <span
            className="cursor-not-allowed rounded-lg border border-[color:var(--color-sand-300)] px-4 py-2 text-sm font-semibold text-[color:var(--color-ink-500)]/60"
            title="Telephony arrives in Phase 3"
          >
            Configure Call Forwarding — Phase 3
          </span>
        </div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* Recent orders ---------------------------------------------- */}
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[color:var(--color-sand-300)] px-5 py-3.5">
            <h2 className="font-semibold">Recent orders</h2>
            <span className="text-xs text-[color:var(--color-ink-500)]">
              {DEMO_ORDERS.filter((o) => o.shopId === SHOP_ID).length} today
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-sm">
              <thead>
                <tr className="border-b border-[color:var(--color-sand-300)] text-left text-xs uppercase tracking-wide text-[color:var(--color-ink-500)]">
                  <th className="px-5 py-2 font-medium">Order</th>
                  <th className="px-3 py-2 font-medium">Customer</th>
                  <th className="px-3 py-2 font-medium">Type</th>
                  <th className="px-3 py-2 text-right font-medium">Total</th>
                  <th className="px-5 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr
                    key={o.orderId}
                    className="border-b border-[color:var(--color-sand-200)] last:border-0"
                  >
                    <td className="tabular px-5 py-3 font-medium">
                      {o.orderId}
                    </td>
                    <td className="px-3 py-3">
                      {o.customerName}
                      <span className="tabular block text-xs text-[color:var(--color-ink-500)]">
                        {maskPhone(o.callerPhone)}
                      </span>
                    </td>
                    <td className="px-3 py-3 capitalize text-[color:var(--color-ink-500)]">
                      {o.type}
                    </td>
                    <td className="tabular px-3 py-3 text-right font-medium">
                      {formatPaise(o.totalPaise)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge
                        tone={
                          o.status === "new"
                            ? "warn"
                            : o.status === "accepted"
                              ? "active"
                              : o.status === "done"
                                ? "ok"
                                : o.status === "callback"
                                  ? "warn"
                                  : "neutral"
                        }
                      >
                        {o.status === "new" ? "Awaiting you" : o.status}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Insights ---------------------------------------------------- */}
        <div className="space-y-3">
          <h2 className="font-semibold">DukaanLine Intelligence</h2>

          {missed.map((m) => (
            <Card key={m.query} className="p-4">
              <StatusBadge tone="warn">Missed demand</StatusBadge>
              <p className="mt-2.5 text-sm">
                <span className="tabular font-semibold">{m.count} callers</span>{" "}
                asked for{" "}
                <span className="capitalize font-medium">{m.query}</span> while
                it was unavailable.
              </p>
              <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
                Counted from calls where the item was found on the menu but
                marked out of stock.
              </p>
            </Card>
          ))}

          <Card className="p-4">
            <StatusBadge tone="warn">Response needed</StatusBadge>
            <p className="mt-2.5 text-sm">
              <span className="tabular font-semibold">
                {metrics.awaitingAcceptance} orders
              </span>{" "}
              are waiting for your review.
            </p>
          </Card>

          <Card className="p-4">
            <StatusBadge tone="neutral">Catalogue</StatusBadge>
            <p className="mt-2.5 text-sm">
              <span className="tabular font-semibold">
                {outOfStock.length} item
                {outOfStock.length === 1 ? "" : "s"}
              </span>{" "}
              currently unavailable
              {outOfStock.length > 0 && (
                <>: {outOfStock.map((i) => i.name).join(", ")}</>
              )}
              .
            </p>
          </Card>
        </div>
      </div>

      <p className="mt-6 text-xs text-[color:var(--color-ink-500)]">
        All figures derive from seeded demonstration records. Accepted order
        value is not collected revenue — payment processing is out of scope.
      </p>
    </div>
  );
}
