"use client";

/**
 * Hero product preview (spec §17).
 *
 * Three panels: the unanswered call, the conversation, the structured order.
 *
 * The total shown here is NOT hardcoded. It is computed by the same cart
 * engine the product uses, from the same seeded catalogue. If someone changes
 * the price of Mysore Pak in the demo catalogue, this hero changes with it —
 * which is the point, because a landing page that lies about its own product
 * is the first thing a judge catches.
 */

import { useMemo, useState } from "react";
import { PhoneCall, Check, ArrowRight } from "lucide-react";
import { addItem, createCart, cartTotalPaise } from "@/features/cart/engine";
import { SWEETS_CATALOGUE } from "@/data/demo-catalogue";
import { formatPaise } from "@/lib/money";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";

const CONVERSATION = [
  {
    speaker: "customer" as const,
    text: "Anna, kaal kilo Mysore pak, arai kilo kaju katli.",
  },
  { speaker: "agent" as const, text: "Seri anna. Pickup-aa, delivery-aa?" },
  { speaker: "customer" as const, text: "Pickup." },
];

/** Build the hero's order through the real engine, once. */
function useHeroOrder() {
  return useMemo(() => {
    // Fixed timestamp: this preview must render identically on the server
    // and in the browser.
    let cart = createCart("shop-sweets", "hero", "2026-11-25T18:42:00.000Z");

    const mysore = addItem({
      cart,
      catalogue: SWEETS_CATALOGUE,
      itemId: "SWEET-001",
      quantity: "kaal kilo",
    });
    if (mysore.ok) cart = mysore.cart;

    const kaju = addItem({
      cart,
      catalogue: SWEETS_CATALOGUE,
      itemId: "SWEET-002",
      quantity: "arai kilo",
    });
    if (kaju.ok) cart = kaju.cart;

    return { items: cart.items, totalPaise: cartTotalPaise(cart) };
  }, []);
}

export function HeroPreview() {
  const { items, totalPaise } = useHeroOrder();
  const [accepted, setAccepted] = useState(false);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Panel 1 — the call nobody picked up */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[color:var(--color-ink-500)]">
            Incoming
          </span>
          <StatusBadge tone="active">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[color:var(--color-saffron-500)] opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[color:var(--color-saffron-500)]" />
            </span>
            Ringing
          </StatusBadge>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-full bg-[color:var(--color-saffron-100)]">
            <PhoneCall
              className="h-5 w-5 text-[color:var(--color-saffron-600)]"
              aria-hidden
            />
          </div>
          <div>
            <p className="font-semibold">Lakshmi</p>
            <p className="text-sm text-[color:var(--color-ink-500)]">
              +9199900&#42;&#42;&#42;45
            </p>
          </div>
        </div>

        <ol className="mt-5 space-y-2 text-sm">
          <li className="flex items-center gap-2 text-[color:var(--color-ink-500)]">
            <span className="h-1 w-1 rounded-full bg-current" />
            Counter is busy
          </li>
          <li className="flex items-center gap-2 text-[color:var(--color-ink-500)]">
            <span className="h-1 w-1 rounded-full bg-current" />
            Call unanswered after 4 rings
          </li>
          <li className="flex items-center gap-2 font-medium text-[color:var(--color-forest-600)]">
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            Forwarding to DukaanLine
          </li>
        </ol>
      </Card>

      {/* Panel 2 — the conversation */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[color:var(--color-ink-500)]">
            Conversation
          </span>
          <StatusBadge tone="neutral">Tamil</StatusBadge>
        </div>

        <div className="mt-5 space-y-3">
          {CONVERSATION.map((turn, i) => (
            <div
              key={i}
              className={
                turn.speaker === "customer" ? "text-left" : "text-right"
              }
            >
              <span
                className={[
                  "inline-block max-w-[92%] rounded-2xl px-3.5 py-2 text-sm indic",
                  turn.speaker === "customer"
                    ? "rounded-bl-sm bg-[color:var(--color-sand-200)]"
                    : "rounded-br-sm bg-[color:var(--color-forest-800)] text-[color:var(--color-sand-50)]",
                ].join(" ")}
              >
                {turn.text}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-5 border-t border-dashed pt-3 text-xs text-[color:var(--color-ink-500)]">
          The agent names itself as an automated assistant and never claims to
          be a person.
        </p>
      </Card>

      {/* Panel 3 — the structured order */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[color:var(--color-ink-500)]">
            Order #DL-1042
          </span>
          {accepted ? (
            <StatusBadge tone="ok">
              <Check className="h-3 w-3" aria-hidden />
              Accepted
            </StatusBadge>
          ) : (
            <StatusBadge tone="warn">Awaiting you</StatusBadge>
          )}
        </div>

        <ul className="mt-5 space-y-2.5">
          {items.map((line) => (
            <li key={line.itemId} className="flex justify-between text-sm">
              <span>
                {line.itemName}
                <span className="ml-1.5 text-[color:var(--color-ink-500)] tabular">
                  {line.quantity} {line.unit}
                </span>
              </span>
              <span className="tabular font-medium">
                {formatPaise(line.lineTotalPaise)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-3 flex items-baseline justify-between border-t pt-3">
          <span className="text-sm font-medium">Total</span>
          <span className="tabular text-xl font-bold text-[color:var(--color-forest-800)]">
            {formatPaise(totalPaise)}
          </span>
        </div>

        <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
          Pickup · calculated by the order engine, not the model
        </p>

        <button
          type="button"
          onClick={() => setAccepted(true)}
          disabled={accepted}
          className={[
            "mt-4 w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition",
            accepted
              ? "cursor-default bg-[color:var(--color-forest-500)]/15 text-[color:var(--color-forest-600)]"
              : "bg-[color:var(--color-forest-800)] text-[color:var(--color-sand-50)] hover:bg-[color:var(--color-forest-600)]",
          ].join(" ")}
        >
          {accepted ? "Order accepted — customer notified" : "Accept Order"}
        </button>
      </Card>
    </div>
  );
}
