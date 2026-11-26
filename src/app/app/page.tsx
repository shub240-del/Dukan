"use client";

/**
 * Dashboard overview (spec §38, §39, §40).
 *
 * Every number is computed from live store state, so placing a test call in
 * the voice laboratory moves these figures immediately. Nothing here is
 * hardcoded — §38 requires the metrics to reconcile with actual records.
 */

import Link from "next/link";
import { motion } from "framer-motion";
import {
  PhoneCall,
  ClipboardList,
  Clock,
  TrendingUp,
  Mic,
  ArrowRight,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusPill } from "@/components/orders/StatusPill";
import { OrderActions } from "@/components/orders/OrderActions";
import { formatPaise, sumPaise } from "@/lib/money";
import { maskPhone } from "@/data/demo-shops";
import {
  useActiveShop,
  useActiveCatalogue,
  useShopOrders,
  useShopCalls,
  useShopSettings,
} from "@/stores/demo-store";
import { Today } from "@/components/ui/Time";

function Metric({
  label,
  value,
  sub,
  icon: Icon,
  delay,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
    >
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
    </motion.div>
  );
}

export default function DashboardOverview() {
  const shop = useActiveShop();
  const orders = useShopOrders();
  const calls = useShopCalls();
  const catalogue = useActiveCatalogue();
  const settings = useShopSettings();

  const acceptedLike = orders.filter(
    (o) => o.status === "accepted" || o.status === "done",
  );
  const acceptedValue = sumPaise(acceptedLike.map((o) => o.totalPaise));
  const avg =
    acceptedLike.length > 0
      ? Math.round(acceptedValue / acceptedLike.length)
      : 0;
  const awaiting = orders.filter((o) => o.status === "new");
  const conversion =
    calls.length > 0 ? Math.round((orders.length / calls.length) * 100) : 0;

  // Missed demand: calls where a real menu item was asked for and refused.
  const missed = new Map<string, number>();
  for (const c of calls) {
    for (const entry of c.toolLog) {
      if (entry.outcome === "found_out_of_stock") {
        const q = String(entry.input.query ?? "unknown");
        missed.set(q, (missed.get(q) ?? 0) + 1);
      }
    }
  }
  const missedList = [...missed.entries()].sort((a, b) => b[1] - a[1]);
  const outOfStock = catalogue.filter((i) => i.active && !i.inStock);

  const peakHour = (() => {
    const byHour = new Map<number, number>();
    for (const c of calls) {
      const h = new Date(c.startedAt).getHours();
      byHour.set(h, (byHour.get(h) ?? 0) + 1);
    }
    const top = [...byHour.entries()].sort((a, b) => b[1] - a[1])[0];
    return top ? `${top[0]}:00–${top[0] + 1}:00` : null;
  })();

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title={`Good evening, ${shop.ownerName.split(" ")[0]}.`}
        subtitle={`Here's what's happening at ${shop.name} today.`}
        actions={
          <StatusBadge tone="neutral">
            <Today /> · IST
          </StatusBadge>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label="Calls handled"
          value={String(calls.length)}
          sub="by the order line"
          icon={PhoneCall}
          delay={0}
        />
        <Metric
          label="Orders captured"
          value={String(orders.length)}
          sub={`${conversion}% of handled calls`}
          icon={ClipboardList}
          delay={0.05}
        />
        <Metric
          label="Awaiting your acceptance"
          value={String(awaiting.length)}
          sub="nothing promised until you accept"
          icon={Clock}
          delay={0.1}
        />
        <Metric
          label="Accepted order value"
          value={formatPaise(acceptedValue)}
          sub={`avg ${formatPaise(avg)} · not collected revenue`}
          icon={TrendingUp}
          delay={0.15}
        />
      </div>

      {/* Live activity hero ------------------------------------------- */}
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">DukaanLine is ready to answer</h2>
            <p className="mt-1 text-sm text-[color:var(--color-ink-500)]">
              Voice call simulation available. Live telephony is not
              configured, so no real calls are being forwarded.
            </p>
          </div>
          <StatusBadge tone="warn">Simulated</StatusBadge>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/app/voice-agent">
            <Button variant="accent">
              <Mic className="h-3.5 w-3.5" />
              Start a test call
            </Button>
          </Link>
          <Link href="/app/integrations">
            <Button variant="outline">Configure call forwarding</Button>
          </Link>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* Orders needing action ------------------------------------- */}
        <div className="space-y-4">
          {awaiting.length > 0 && (
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-[color:var(--color-sand-300)] px-5 py-3">
                <h2 className="font-semibold">Waiting for you</h2>
                <StatusBadge tone="warn">{awaiting.length}</StatusBadge>
              </div>
              <ul className="divide-y divide-[color:var(--color-sand-200)]">
                {awaiting.slice(0, 3).map((o) => (
                  <li
                    key={o.orderId}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/app/orders/${o.orderId}`}
                        className="tabular text-sm font-medium underline-offset-2 hover:underline"
                      >
                        {o.orderId}
                      </Link>
                      <p className="text-xs text-[color:var(--color-ink-500)]">
                        {o.customerName} · {o.type} ·{" "}
                        {formatPaise(o.totalPaise)}
                      </p>
                    </div>
                    <OrderActions order={o} size="sm" />
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-[color:var(--color-sand-300)] px-5 py-3">
              <h2 className="font-semibold">Recent orders</h2>
              <Link
                href="/app/orders"
                className="flex items-center gap-1 text-xs text-[color:var(--color-ink-500)] transition-colors hover:text-[color:var(--color-ink-900)]"
              >
                See all
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-[color:var(--color-sand-300)] text-left text-xs uppercase tracking-wide text-[color:var(--color-ink-500)]">
                    <th className="px-5 py-2 font-medium">Order</th>
                    <th className="px-3 py-2 font-medium">Customer</th>
                    <th className="px-3 py-2 text-right font-medium">Total</th>
                    <th className="px-5 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 6).map((o) => (
                    <tr
                      key={o.orderId}
                      className="border-b border-[color:var(--color-sand-200)] transition-colors last:border-0 hover:bg-[color:var(--color-sand-100)]"
                    >
                      <td className="px-5 py-3">
                        <Link
                          href={`/app/orders/${o.orderId}`}
                          className="tabular font-medium underline-offset-2 hover:underline"
                        >
                          {o.orderId}
                        </Link>
                      </td>
                      <td className="px-3 py-3">
                        {o.customerName}
                        <span className="tabular block text-xs text-[color:var(--color-ink-500)]">
                          {settings.maskPhoneNumbers
                            ? maskPhone(o.callerPhone)
                            : o.callerPhone}
                        </span>
                      </td>
                      <td className="tabular px-3 py-3 text-right font-medium">
                        {formatPaise(o.totalPaise)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Intelligence ---------------------------------------------- */}
        <div className="space-y-3">
          <h2 className="font-semibold">DukaanLine Intelligence</h2>

          {missedList.map(([query, count]) => (
            <Card key={query} className="p-4">
              <StatusBadge tone="warn">Missed demand</StatusBadge>
              <p className="mt-2.5 text-sm">
                <span className="tabular font-semibold">{count} callers</span>{" "}
                asked for{" "}
                <span className="font-medium capitalize">{query}</span> while it
                was unavailable.
              </p>
              <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
                Counted from calls where the item was on the menu but out of
                stock.
              </p>
              <Link href="/app/catalogue">
                <Button variant="ghost" size="sm" className="mt-2 px-0">
                  Open catalogue
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </Card>
          ))}

          {peakHour && (
            <Card className="p-4">
              <StatusBadge tone="neutral">Peak hours</StatusBadge>
              <p className="mt-2.5 text-sm">
                Highest call volume today was{" "}
                <span className="tabular font-semibold">{peakHour}</span>.
              </p>
              <Link href="/app/analytics">
                <Button variant="ghost" size="sm" className="mt-2 px-0">
                  See analytics
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </Card>
          )}

          <Card className="p-4">
            <StatusBadge tone={awaiting.length > 0 ? "warn" : "ok"}>
              Response needed
            </StatusBadge>
            <p className="mt-2.5 text-sm">
              {awaiting.length === 0 ? (
                "You're all caught up."
              ) : (
                <>
                  <span className="tabular font-semibold">
                    {awaiting.length} order{awaiting.length === 1 ? "" : "s"}
                  </span>{" "}
                  waiting for your review.
                </>
              )}
            </p>
          </Card>

          <Card className="p-4">
            <StatusBadge tone="neutral">Catalogue</StatusBadge>
            <p className="mt-2.5 text-sm">
              <span className="tabular font-semibold">
                {outOfStock.length} item{outOfStock.length === 1 ? "" : "s"}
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

      <p className="text-xs text-[color:var(--color-ink-500)]">
        All figures derive from this browser&apos;s demonstration records.
        Accepted order value is not collected revenue — payment processing is
        out of scope.
      </p>
    </div>
  );
}
