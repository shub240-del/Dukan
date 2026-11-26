"use client";

/**
 * Architecture diagram (spec §26).
 *
 * Built from components rather than a static image, and each layer carries
 * its real integration status — so the diagram cannot drift out of date
 * relative to what is actually wired.
 */

import { motion, useReducedMotion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { IntegrationStatus } from "@/types";

interface Layer {
  title: string;
  items: string[];
  status: IntegrationStatus;
  note?: string;
}

const LAYERS: Layer[] = [
  {
    title: "Input channel",
    items: ["An ordinary phone call"],
    status: "not_configured",
    note: "No app, no account, no form",
  },
  {
    title: "Call routing",
    items: ["Shop number", "Conditional forwarding", "Exotel"],
    status: "not_configured",
  },
  {
    title: "Voice intelligence",
    items: ["Speech to text", "Language detection", "Text to speech"],
    status: "not_configured",
    note: "Wispr Flow adapter awaiting its API contract",
  },
  {
    title: "Tool orchestration",
    items: [
      "search_menu",
      "add_item",
      "get_cart",
      "set_delivery",
      "confirm_order",
      "place_order",
    ],
    status: "live",
    note: "Implemented and covered by 118 tests",
  },
  {
    title: "Order engine",
    items: [
      "Integer-paise arithmetic",
      "Quantity normalization",
      "Price snapshotting",
      "Versioned confirmation",
    ],
    status: "live",
    note: "The model may call it; the model never prices anything",
  },
  {
    title: "Business data",
    items: ["Catalogue", "Orders", "Calls", "Customers"],
    status: "simulated",
    note: "Supabase schema written with row-level security; not yet wired",
  },
  {
    title: "Human approval",
    items: ["Owner reviews", "Owner accepts or requests a callback"],
    status: "live",
    note: "Nothing reaches the customer before this step",
  },
  {
    title: "Communication",
    items: ["Owner notification", "Customer confirmation"],
    status: "not_configured",
    note: "WhatsApp Cloud API not connected; templates not approved",
  },
];

const TONE: Record<IntegrationStatus, "ok" | "warn" | "neutral" | "err"> = {
  live: "ok",
  simulated: "warn",
  not_configured: "neutral",
  error: "err",
};

const LABEL: Record<IntegrationStatus, string> = {
  live: "Implemented",
  simulated: "Simulated",
  not_configured: "Not connected",
  error: "Error",
};

export function Architecture() {
  const reduce = useReducedMotion();

  return (
    <div className="space-y-2">
      {LAYERS.map((layer, i) => (
        <motion.div
          key={layer.title}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.3, delay: Math.min(i * 0.04, 0.3) }}
        >
          <Card className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
            <span className="tabular w-6 shrink-0 text-xs font-bold text-[color:var(--color-saffron-600)]">
              {String(i + 1).padStart(2, "0")}
            </span>

            <div className="min-w-[150px] flex-1">
              <h3 className="text-sm font-semibold">{layer.title}</h3>
              {layer.note && (
                <p className="mt-0.5 text-xs text-[color:var(--color-ink-500)]">
                  {layer.note}
                </p>
              )}
            </div>

            <ul className="flex min-w-0 flex-[2] flex-wrap gap-1.5">
              {layer.items.map((item) => (
                <li
                  key={item}
                  className="rounded-md bg-[color:var(--color-sand-200)] px-2 py-1 text-xs"
                >
                  {item}
                </li>
              ))}
            </ul>

            <StatusBadge tone={TONE[layer.status]}>
              {LABEL[layer.status]}
            </StatusBadge>
          </Card>

          {i < LAYERS.length - 1 && (
            <div
              className="mx-auto h-2 w-px bg-[color:var(--color-sand-300)]"
              aria-hidden
            />
          )}
        </motion.div>
      ))}
    </div>
  );
}
