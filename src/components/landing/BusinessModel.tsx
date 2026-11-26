"use client";

/**
 * Business model and competitive positioning (spec §31, §32).
 *
 * Prices are marked as hypotheses, because they are. The comparison table
 * uses honest labels rather than a column of ticks against a column of
 * crosses — competing categories do many of these things, and pretending
 * otherwise is the fastest way to lose a judge's trust.
 */

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs } from "@/components/ui/Tabs";

const PLANS = [
  {
    name: "Starter",
    price: "₹299",
    for: "Low-volume neighbourhood shops",
    includes: [
      "Order dashboard",
      "Catalogue management",
      "Limited included voice usage",
    ],
  },
  {
    name: "Growth",
    price: "₹799",
    for: "Busy shops with evening rush",
    includes: [
      "Everything in Starter",
      "Repeat customer handling",
      "Multilingual configuration",
      "Analytics and WhatsApp workflow",
    ],
    featured: true,
  },
  {
    name: "Business",
    price: "₹1,499+",
    for: "Multiple outlets",
    includes: [
      "Everything in Growth",
      "Multiple shops",
      "Advanced reporting",
      "Higher usage allowance",
    ],
  },
];

type Cell = "designed" | "typical" | "varies" | "no" | "planned";

const CELL_LABEL: Record<Cell, string> = {
  designed: "Designed for",
  typical: "Typical",
  varies: "Varies",
  no: "No",
  planned: "Planned",
};

const CELL_TONE: Record<Cell, "ok" | "warn" | "neutral"> = {
  designed: "ok",
  typical: "ok",
  varies: "warn",
  no: "neutral",
  planned: "warn",
};

const COLUMNS = [
  "Manual phone",
  "Traditional IVR",
  "Generic AI receptionist",
  "Delivery marketplace",
  "DukaanLine",
];

const ROWS: Array<{ label: string; cells: Cell[] }> = [
  { label: "Works on an ordinary phone call", cells: ["typical", "typical", "typical", "no", "designed"] },
  { label: "Regional-language conversation", cells: ["typical", "varies", "varies", "varies", "designed"] },
  { label: "No customer app required", cells: ["typical", "typical", "typical", "no", "designed"] },
  { label: "Orders grounded in the shop's own catalogue", cells: ["typical", "no", "varies", "typical", "designed"] },
  { label: "Fractional local units (kaal kilo)", cells: ["typical", "no", "no", "varies", "designed"] },
  { label: "Shop keeps its own catalogue and margin", cells: ["typical", "typical", "typical", "no", "designed"] },
  { label: "Owner approves before anything is promised", cells: ["typical", "no", "varies", "no", "designed"] },
  { label: "Pharmacy safety refusals", cells: ["varies", "no", "no", "varies", "designed"] },
  { label: "Structured record the owner can act on", cells: ["no", "no", "varies", "typical", "designed"] },
];

export function BusinessModel() {
  const [tab, setTab] = useState("pricing");

  return (
    <div className="space-y-6">
      <Tabs
        tabs={[
          { key: "pricing", label: "Proposed pricing" },
          { key: "compare", label: "How it compares" },
        ]}
        active={tab}
        onChange={setTab}
        idPrefix="business"
      />

      {tab === "pricing" ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {PLANS.map((p) => (
              <Card
                key={p.name}
                className={`flex flex-col p-5 ${
                  p.featured
                    ? "border-[color:var(--color-forest-500)]/40 bg-[color:var(--color-forest-500)]/[0.04]"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{p.name}</h3>
                  {p.featured && <StatusBadge tone="ok">Most shops</StatusBadge>}
                </div>
                <p className="tabular mt-3 text-2xl font-bold">
                  {p.price}
                  <span className="text-sm font-normal text-[color:var(--color-ink-500)]">
                    /month
                  </span>
                </p>
                <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
                  {p.for}
                </p>
                <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                  {p.includes.map((inc) => (
                    <li key={inc} className="flex gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[color:var(--color-saffron-500)]" />
                      {inc}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>

          <Card className="p-4">
            <StatusBadge tone="warn">Pricing hypothesis</StatusBadge>
            <p className="mt-2.5 text-sm leading-relaxed">
              These are proposed prices, not validated ones. Telephony minutes
              and model inference are variable costs, so no plan promises
              unlimited calls — a flat fee that did would lose money on exactly
              the busiest shops this product is for. Usage-based billing is the
              intended extension.
            </p>
          </Card>
        </>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-[color:var(--color-sand-300)]">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-[color:var(--color-ink-500)]">
                    Capability
                  </th>
                  {COLUMNS.map((c) => (
                    <th
                      key={c}
                      className={`px-3 py-3 text-left text-xs font-medium ${
                        c === "DukaanLine"
                          ? "text-[color:var(--color-forest-800)]"
                          : "text-[color:var(--color-ink-500)]"
                      }`}
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr
                    key={row.label}
                    className="border-b border-[color:var(--color-sand-200)] last:border-0"
                  >
                    <td className="px-4 py-2.5">{row.label}</td>
                    {row.cells.map((cell, i) => (
                      <td key={i} className="px-3 py-2.5">
                        <StatusBadge tone={CELL_TONE[cell]}>
                          {CELL_LABEL[cell]}
                        </StatusBadge>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-[color:var(--color-sand-300)] px-4 py-3 text-xs text-[color:var(--color-ink-500)]">
            &ldquo;Typical&rdquo; means most products in that category do this.
            A human answering the phone does most of this well — the problem
            is that nobody is free to answer.
          </p>
        </Card>
      )}
    </div>
  );
}
