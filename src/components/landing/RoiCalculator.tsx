"use client";

/**
 * ROI calculator (spec §28).
 *
 * Every figure is a projection from the owner's own assumptions, labelled as
 * such. It deliberately separates recovered order VALUE from contribution,
 * because conflating the two is how this kind of calculator usually lies.
 */

import { useState } from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatPaise } from "@/lib/money";

interface Inputs {
  missedCallsPerDay: number;
  conversionPct: number;
  averageOrderRupees: number;
  operatingDays: number;
  grossMarginPct: number;
  serviceCostRupees: number;
}

const DEFAULTS: Inputs = {
  missedCallsPerDay: 15,
  conversionPct: 40,
  averageOrderRupees: 250,
  operatingDays: 26,
  grossMarginPct: 25,
  serviceCostRupees: 799,
};

const FIELDS: Array<{
  key: keyof Inputs;
  label: string;
  min: number;
  max: number;
  step: number;
  suffix?: string;
}> = [
  { key: "missedCallsPerDay", label: "Missed calls per day", min: 0, max: 60, step: 1 },
  { key: "conversionPct", label: "Of those, share that would have ordered", min: 0, max: 100, step: 5, suffix: "%" },
  { key: "averageOrderRupees", label: "Average order value", min: 50, max: 2000, step: 10, suffix: "₹" },
  { key: "operatingDays", label: "Operating days per month", min: 1, max: 31, step: 1 },
  { key: "grossMarginPct", label: "Gross margin", min: 1, max: 80, step: 1, suffix: "%" },
  { key: "serviceCostRupees", label: "Monthly service cost", min: 0, max: 5000, step: 50, suffix: "₹" },
];

export function RoiCalculator() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULTS);

  const monthlyOrders = Math.round(
    inputs.missedCallsPerDay * (inputs.conversionPct / 100) * inputs.operatingDays,
  );
  // Everything below is computed in paise, same as the product.
  const grossValuePaise = monthlyOrders * Math.round(inputs.averageOrderRupees * 100);
  const contributionPaise = Math.round(
    grossValuePaise * (inputs.grossMarginPct / 100),
  );
  const netPaise = contributionPaise - Math.round(inputs.serviceCostRupees * 100);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <h3 className="font-semibold">Your assumptions</h3>
        <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
          Nothing here is measured. Put in numbers you recognise from your own
          shop.
        </p>

        <div className="mt-4 space-y-4">
          {FIELDS.map((f) => (
            <label key={f.key} className="block">
              <span className="flex items-baseline justify-between">
                <span className="text-sm">{f.label}</span>
                <span className="tabular text-sm font-semibold">
                  {f.suffix === "₹" ? "₹" : ""}
                  {inputs[f.key].toLocaleString("en-IN")}
                  {f.suffix === "%" ? "%" : ""}
                </span>
              </span>
              <input
                type="range"
                min={f.min}
                max={f.max}
                step={f.step}
                value={inputs[f.key]}
                onChange={(e) =>
                  setInputs((v) => ({ ...v, [f.key]: Number(e.target.value) }))
                }
                className="mt-1.5 w-full accent-[color:var(--color-saffron-500)]"
              />
            </label>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Projection</h3>
          <StatusBadge tone="warn">Illustrative</StatusBadge>
        </div>

        <dl className="mt-4 flex-1 space-y-3">
          {[
            {
              label: "Additional orders a month",
              value: monthlyOrders.toLocaleString("en-IN"),
              note: "missed calls × conversion × operating days",
            },
            {
              label: "Additional order value",
              value: formatPaise(grossValuePaise),
              note: "not revenue received — orders captured",
            },
            {
              label: "Gross contribution",
              value: formatPaise(contributionPaise),
              note: `order value × ${inputs.grossMarginPct}% margin`,
            },
          ].map((row) => (
            <div
              key={row.label}
              className="border-b border-[color:var(--color-sand-200)] pb-3 last:border-0"
            >
              <dt className="text-sm text-[color:var(--color-ink-500)]">
                {row.label}
              </dt>
              <dd className="tabular mt-0.5 text-xl font-bold">{row.value}</dd>
              <dd className="mt-0.5 text-xs text-[color:var(--color-ink-500)]">
                {row.note}
              </dd>
            </div>
          ))}
        </dl>

        <motion.div
          key={netPaise}
          initial={{ scale: 1.03 }}
          animate={{ scale: 1 }}
          className={`mt-2 rounded-lg p-4 ${
            netPaise >= 0
              ? "bg-[color:var(--color-forest-500)]/10"
              : "bg-[color:var(--color-err)]/10"
          }`}
        >
          <p className="text-sm font-medium">
            After the service cost
          </p>
          <p
            className={`tabular mt-1 text-2xl font-bold ${
              netPaise >= 0
                ? "text-[color:var(--color-forest-600)]"
                : "text-[color:var(--color-err)]"
            }`}
          >
            {formatPaise(netPaise)}
          </p>
          <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
            {netPaise >= 0
              ? "Estimated monthly contribution after paying for the service."
              : "At these assumptions the service costs more than it recovers."}
          </p>
        </motion.div>

        <p className="mt-3 text-xs leading-relaxed text-[color:var(--color-ink-500)]">
          These are projections from assumptions you chose, not results from a
          pilot. Recovered order value is not profit, and telephony and model
          usage carry variable costs that a flat monthly price would have to
          absorb.
        </p>
      </Card>
    </div>
  );
}
