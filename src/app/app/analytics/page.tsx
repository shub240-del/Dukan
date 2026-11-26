"use client";

/**
 * Analytics (spec §66).
 *
 * Every series here is computed from the stored orders and calls. Metric
 * definitions are printed next to the charts, because "conversion" means
 * nothing until you say which denominator it uses.
 *
 * No dual-axis charts: two measures of different scale get two charts.
 */

import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { formatPaise, sumPaise } from "@/lib/money";
import { CHART_SERIES, CHART_INK } from "@/lib/chart-palette";
import { useShopOrders, useShopCalls, useActiveCatalogue } from "@/stores/demo-store";

const TOOLTIP_STYLE = {
  background: "var(--color-sand-50)",
  border: "1px solid var(--color-sand-300)",
  borderRadius: "0.5rem",
  fontSize: "0.8125rem",
  color: "var(--color-ink-900)",
};

function ChartCard({
  title,
  definition,
  children,
}: {
  title: string;
  definition: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
        {definition}
      </p>
      <div className="mt-4 h-60">{children}</div>
    </Card>
  );
}

export default function AnalyticsPage() {
  const orders = useShopOrders();
  const calls = useShopCalls();
  const catalogue = useActiveCatalogue();
  const [view, setView] = useState("charts");

  /* ---- derived series ------------------------------------------------ */

  const byHour = useMemo(() => {
    const buckets = new Map<number, { calls: number; orders: number }>();
    for (let h = 9; h <= 21; h++) buckets.set(h, { calls: 0, orders: 0 });

    for (const c of calls) {
      const h = new Date(c.startedAt).getHours();
      const b = buckets.get(h);
      if (b) b.calls += 1;
    }
    for (const o of orders) {
      const h = new Date(o.createdAt).getHours();
      const b = buckets.get(h);
      if (b) b.orders += 1;
    }
    return [...buckets.entries()].map(([hour, v]) => ({
      hour: `${hour}:00`,
      ...v,
    }));
  }, [calls, orders]);

  const byLanguage = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) {
      counts.set(o.language, (counts.get(o.language) ?? 0) + 1);
    }
    return [...counts.entries()].map(([language, count]) => ({
      language: language.toUpperCase(),
      count,
    }));
  }, [orders]);

  const topItems = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) {
      for (const line of o.items) {
        counts.set(line.itemName, (counts.get(line.itemName) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [orders]);

  const missedDemand = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of calls) {
      for (const entry of c.toolLog) {
        if (entry.outcome === "found_out_of_stock") {
          const q = String(entry.input.query ?? "unknown");
          counts.set(q, (counts.get(q) ?? 0) + 1);
        }
      }
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [calls]);

  const statusMix = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) counts.set(o.status, (counts.get(o.status) ?? 0) + 1);
    return [...counts.entries()].map(([status, count]) => ({ status, count }));
  }, [orders]);

  const acceptedValue = sumPaise(
    orders
      .filter((o) => o.status === "accepted" || o.status === "done")
      .map((o) => o.totalPaise),
  );

  const conversion =
    calls.length > 0 ? Math.round((orders.length / calls.length) * 100) : 0;

  function exportCsv() {
    const rows = [
      ["metric", "value"],
      ["calls_handled", String(calls.length)],
      ["orders_captured", String(orders.length)],
      ["call_to_order_conversion_pct", String(conversion)],
      ["accepted_order_value_inr", (acceptedValue / 100).toFixed(2)],
      ["items_out_of_stock", String(catalogue.filter((i) => !i.inStock).length)],
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `dukaanline-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report exported");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title="Analytics"
        subtitle="Derived from the orders and calls this shop actually has."
        actions={
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export report
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Calls handled", value: String(calls.length) },
          { label: "Orders captured", value: String(orders.length) },
          { label: "Call-to-order", value: `${conversion}%` },
          { label: "Accepted value", value: formatPaise(acceptedValue) },
        ].map((m) => (
          <Card key={m.label} className="p-4">
            <p className="text-sm text-[color:var(--color-ink-500)]">
              {m.label}
            </p>
            <p className="tabular mt-1 text-xl font-bold">{m.value}</p>
          </Card>
        ))}
      </div>

      <Tabs
        tabs={[
          { key: "charts", label: "Charts" },
          { key: "table", label: "Table view" },
        ]}
        active={view}
        onChange={setView}
        idPrefix="analytics"
      />

      {view === "charts" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard
            title="Calls and orders by hour"
            definition="Two series on one count axis. Peak call volume is where an unanswered phone costs the most."
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byHour} barGap={2}>
                <CartesianGrid
                  stroke={CHART_INK.grid}
                  vertical={false}
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 11, fill: CHART_INK.label }}
                  tickLine={false}
                  axisLine={{ stroke: CHART_INK.grid }}
                  interval={1}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: CHART_INK.label }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
                <Legend wrapperStyle={{ fontSize: 12, color: CHART_INK.label }} />
                <Bar
                  dataKey="calls"
                  name="Calls"
                  fill={CHART_SERIES[1]}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="orders"
                  name="Orders"
                  fill={CHART_SERIES[0]}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Orders over the day"
            definition="Cumulative order count, so the shape shows when the shop earns its day."
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={byHour.reduce<Array<{ hour: string; cumulative: number }>>(
                  (acc, row) => {
                    const prev = acc[acc.length - 1]?.cumulative ?? 0;
                    acc.push({ hour: row.hour, cumulative: prev + row.orders });
                    return acc;
                  },
                  [],
                )}
              >
                <CartesianGrid
                  stroke={CHART_INK.grid}
                  vertical={false}
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 11, fill: CHART_INK.label }}
                  tickLine={false}
                  axisLine={{ stroke: CHART_INK.grid }}
                  interval={1}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: CHART_INK.label }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line
                  type="monotone"
                  dataKey="cumulative"
                  name="Orders so far"
                  stroke={CHART_SERIES[0]}
                  strokeWidth={2}
                  dot={{ r: 3, fill: CHART_SERIES[0] }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Most requested items"
            definition="How often an item appeared on a captured order."
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topItems} layout="vertical" margin={{ left: 28 }}>
                <CartesianGrid
                  stroke={CHART_INK.grid}
                  horizontal={false}
                  strokeDasharray="3 3"
                />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: CHART_INK.label }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tick={{ fontSize: 11, fill: CHART_INK.label }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
                <Bar
                  dataKey="count"
                  name="Times ordered"
                  fill={CHART_SERIES[0]}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Demand you could not serve"
            definition="Calls where the caller named an item that exists on the menu but was marked out of stock."
          >
            {missedDemand.length === 0 ? (
              <div className="grid h-full place-items-center text-sm text-[color:var(--color-ink-500)]">
                Nothing was asked for and refused today.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={missedDemand}
                  layout="vertical"
                  margin={{ left: 28 }}
                  // A single category would otherwise stretch one bar across
                  // the whole plot and read as a solid block.
                  barCategoryGap={missedDemand.length < 3 ? "45%" : "20%"}
                >
                  <CartesianGrid
                    stroke={CHART_INK.grid}
                    horizontal={false}
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: CHART_INK.label }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    domain={[0, (max: number) => Math.max(5, max + 1)]}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fontSize: 11, fill: CHART_INK.label }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
                  <Bar
                    dataKey="count"
                    name="Callers refused"
                    fill={CHART_SERIES[3]}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <ChartCard
            title="Orders by language"
            definition="The language the caller spoke, as detected on the order."
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byLanguage}>
                <CartesianGrid
                  stroke={CHART_INK.grid}
                  vertical={false}
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="language"
                  tick={{ fontSize: 11, fill: CHART_INK.label }}
                  tickLine={false}
                  axisLine={{ stroke: CHART_INK.grid }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: CHART_INK.label }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
                <Bar dataKey="count" name="Orders" radius={[4, 4, 0, 0]}>
                  {byLanguage.map((_, i) => (
                    <Cell key={i} fill={CHART_SERIES[i % CHART_SERIES.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Order status mix"
            definition="Where today's captured orders currently stand."
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusMix}>
                <CartesianGrid
                  stroke={CHART_INK.grid}
                  vertical={false}
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="status"
                  tick={{ fontSize: 11, fill: CHART_INK.label }}
                  tickLine={false}
                  axisLine={{ stroke: CHART_INK.grid }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: CHART_INK.label }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
                <Bar dataKey="count" name="Orders" radius={[4, 4, 0, 0]}>
                  {statusMix.map((_, i) => (
                    <Cell key={i} fill={CHART_SERIES[i % CHART_SERIES.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[color:var(--color-sand-300)] text-left text-xs uppercase tracking-wide text-[color:var(--color-ink-500)]">
                <th className="px-4 py-2.5 font-medium">Hour</th>
                <th className="px-4 py-2.5 text-right font-medium">Calls</th>
                <th className="px-4 py-2.5 text-right font-medium">Orders</th>
              </tr>
            </thead>
            <tbody>
              {byHour.map((r) => (
                <tr
                  key={r.hour}
                  className="border-b border-[color:var(--color-sand-200)] last:border-0"
                >
                  <td className="tabular px-4 py-2">{r.hour}</td>
                  <td className="tabular px-4 py-2 text-right">{r.calls}</td>
                  <td className="tabular px-4 py-2 text-right">{r.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Card className="p-4">
        <h2 className="text-sm font-semibold">What these numbers are not</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-[color:var(--color-ink-500)]">
          <li>
            <strong>Accepted order value</strong> is the value of orders you
            accepted. It is not revenue received — payment processing is out of
            scope, so nothing here has been collected.
          </li>
          <li>
            <strong>Call-to-order conversion</strong> is captured orders divided
            by handled calls. Enquiries that were never going to be orders are
            in the denominator.
          </li>
          <li>
            Every figure derives from this demo&apos;s simulated calls. None of
            it is measured from a real shop.
          </li>
        </ul>
      </Card>
    </div>
  );
}
