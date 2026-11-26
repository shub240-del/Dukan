"use client";

/**
 * Live calls (spec §41, §42).
 *
 * Every call opens a drawer with its transcript AND its tool log. The tool
 * log is the part that matters during judging: it shows the agent performing
 * structured business actions, not improvising.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Wrench, MessageSquare } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { maskPhone } from "@/data/demo-shops";
import { normalizeText } from "@/lib/search";
import { useShopCalls, useShopSettings } from "@/stores/demo-store";
import type { Call, CallOutcome } from "@/types";
import { format } from "date-fns";

const OUTCOME_LABEL: Record<CallOutcome, string> = {
  order_captured: "Order captured",
  callback_required: "Callback required",
  no_order: "No order",
  transferred: "Transferred",
  active: "Active",
};

const OUTCOME_TONE = {
  order_captured: "ok",
  callback_required: "warn",
  no_order: "neutral",
  transferred: "warn",
  active: "active",
} as const;

const TABS = [
  { key: "all", label: "All calls" },
  { key: "order_captured", label: "Order captured" },
  { key: "transferred", label: "Transferred" },
  { key: "no_order", label: "No order" },
];

function duration(call: Call): string {
  if (!call.endedAt) return "—";
  const ms = new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime();
  if (ms <= 0) return "<1s";
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

export default function CallsPage() {
  const calls = useShopCalls();
  const settings = useShopSettings();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Call | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: calls.length };
    for (const call of calls) c[call.outcome] = (c[call.outcome] ?? 0) + 1;
    return c;
  }, [calls]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return calls.filter((c) => {
      if (tab !== "all" && c.outcome !== tab) return false;
      if (!q) return true;
      return (
        normalizeText(c.callId).includes(q) ||
        normalizeText(c.callerPhone).includes(q)
      );
    });
  }, [calls, tab, query]);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title="Live calls"
        subtitle="Every call the order line handled, with the transcript and the tool calls behind it."
      />

      <Card className="border-[color:var(--color-warn)]/30 bg-[color:var(--color-warn)]/[0.06] p-3.5">
        <p className="text-sm">
          <strong>No live telephony.</strong> Exotel is not configured, so no
          real calls are being forwarded. Every record here is a simulated
          session from the voice laboratory or the seeded demo day.
        </p>
      </Card>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--color-ink-500)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by call id or number…"
          className="w-full rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-[color:var(--color-forest-500)]"
        />
      </div>

      <Tabs
        tabs={TABS.map((t) => ({ ...t, count: counts[t.key] ?? 0 }))}
        active={tab}
        onChange={setTab}
        idPrefix="calls"
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No calls here"
          body="Incoming call activity will appear once your shop number is connected, or as soon as you run a session in the voice laboratory."
          action={
            <Link href="/app/voice-agent">
              <Button variant="accent" size="sm">Start a test call</Button>
            </Link>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-[color:var(--color-sand-300)] text-left text-xs uppercase tracking-wide text-[color:var(--color-ink-500)]">
                  <th className="px-4 py-2.5 font-medium">Call</th>
                  <th className="px-3 py-2.5 font-medium">Caller</th>
                  <th className="px-3 py-2.5 font-medium">Language</th>
                  <th className="px-3 py-2.5 font-medium">Duration</th>
                  <th className="px-3 py-2.5 font-medium">Outcome</th>
                  <th className="px-4 py-2.5 font-medium">Order</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.callId}
                    onClick={() => setSelected(c)}
                    className="cursor-pointer border-b border-[color:var(--color-sand-200)] transition-colors last:border-0 hover:bg-[color:var(--color-sand-100)]"
                  >
                    <td className="tabular px-4 py-3 font-medium">
                      {c.callId}
                      <span className="block text-xs font-normal text-[color:var(--color-ink-500)]">
                        {format(new Date(c.startedAt), "d MMM, h:mm a")}
                      </span>
                    </td>
                    <td className="tabular px-3 py-3">
                      {settings.maskPhoneNumbers
                        ? maskPhone(c.callerPhone)
                        : c.callerPhone}
                    </td>
                    <td className="px-3 py-3 uppercase text-[color:var(--color-ink-500)]">
                      {c.language}
                    </td>
                    <td className="tabular px-3 py-3 text-[color:var(--color-ink-500)]">
                      {duration(c)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge tone={OUTCOME_TONE[c.outcome]}>
                        {OUTCOME_LABEL[c.outcome]}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3">
                      {c.orderId ? (
                        <Link
                          href={`/app/orders/${c.orderId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="tabular text-xs underline-offset-2 hover:underline"
                        >
                          {c.orderId}
                        </Link>
                      ) : (
                        <span className="text-xs text-[color:var(--color-ink-500)]">
                          —
                        </span>
                      )}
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
        title={selected?.callId ?? "Call"}
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-[color:var(--color-ink-500)]">Caller</p>
                <p className="tabular font-medium">
                  {maskPhone(selected.callerPhone)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[color:var(--color-ink-500)]">Mode</p>
                <StatusBadge tone="warn">{selected.mode}</StatusBadge>
              </div>
              <div>
                <p className="text-xs text-[color:var(--color-ink-500)]">Started</p>
                <p className="font-medium">
                  {format(new Date(selected.startedAt), "d MMM, h:mm:ss a")}
                </p>
              </div>
              <div>
                <p className="text-xs text-[color:var(--color-ink-500)]">Outcome</p>
                <StatusBadge tone={OUTCOME_TONE[selected.outcome]}>
                  {OUTCOME_LABEL[selected.outcome]}
                </StatusBadge>
              </div>
            </div>

            <section>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <MessageSquare className="h-3.5 w-3.5" />
                Transcript
              </h3>
              {selected.transcript.length === 0 ? (
                <p className="mt-2 text-sm text-[color:var(--color-ink-500)]">
                  No transcript was retained for this call.
                </p>
              ) : (
                <div className="mt-2 space-y-2">
                  {selected.transcript.map((t, i) => (
                    <div
                      key={i}
                      className={
                        t.speaker === "customer" ? "text-left" : "text-right"
                      }
                    >
                      <span
                        className={`indic inline-block max-w-[85%] rounded-2xl px-3 py-1.5 text-sm ${
                          t.speaker === "customer"
                            ? "rounded-bl-sm bg-[color:var(--color-sand-200)]"
                            : "rounded-br-sm bg-[color:var(--color-forest-800)] text-[color:var(--color-sand-50)]"
                        }`}
                      >
                        {t.text}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <Wrench className="h-3.5 w-3.5" />
                Tool execution timeline
              </h3>
              {selected.toolLog.length === 0 ? (
                <p className="mt-2 text-sm text-[color:var(--color-ink-500)]">
                  No tool calls were recorded.
                </p>
              ) : (
                <ol className="mt-2 space-y-2">
                  {selected.toolLog.map((entry, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] p-3"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="text-xs font-semibold">
                          {entry.tool}
                        </code>
                        <StatusBadge
                          tone={
                            /ok|matched|valid|session_started/.test(
                              entry.outcome,
                            )
                              ? "ok"
                              : "warn"
                          }
                        >
                          {entry.outcome}
                        </StatusBadge>
                      </div>
                      {entry.reason && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[color:var(--color-ink-500)]">
                          {entry.reason}
                        </p>
                      )}
                      <pre className="mt-1.5 overflow-x-auto rounded bg-[color:var(--color-sand-100)] p-2 text-[11px] text-[color:var(--color-ink-500)]">
                        {JSON.stringify(entry.input)}
                      </pre>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <p className="text-xs text-[color:var(--color-ink-500)]">
              Call logs are retained for {settings.callLogRetentionDays} days
              by the configured policy. Raw audio recording is off by default.
            </p>
          </div>
        )}
      </Drawer>
    </div>
  );
}
