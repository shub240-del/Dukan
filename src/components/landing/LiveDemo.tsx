"use client";

/**
 * Embedded voice demo for the landing page (spec §22).
 *
 * A judge should be able to see the product work without entering the
 * dashboard. This runs the same conversation engine the laboratory does, so
 * the totals here are computed, not typed into the markup.
 */

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Phone, Play, RotateCcw, Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatPaise } from "@/lib/money";
import { cartTotalPaise } from "@/features/cart/engine";
import {
  startSession,
  handleUtterance,
  type SessionState,
} from "@/features/conversation/engine";
import { SCENARIOS } from "@/data/demo-scenarios";
import { DEMO_SHOPS } from "@/data/demo-shops";
import { catalogueForShop } from "@/data/demo-catalogue";

const FEATURED = ["sweets_tamil", "ambiguous", "out_of_stock", "pharmacy_safety"];
const STEP_MS = 1500;

export function LiveDemo() {
  const [key, setKey] = useState(FEATURED[0]);
  const [session, setSession] = useState<SessionState | null>(null);
  const [running, setRunning] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [accepted, setAccepted] = useState(false);

  const scenario = SCENARIOS.find((s) => s.key === key)!;
  const shop = DEMO_SHOPS.find((s) => s.shopId === scenario.shopId)!;
  const catalogue = catalogueForShop(scenario.shopId);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runCount = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({
      top: scroller.current.scrollHeight,
      behavior: "smooth",
    });
  }, [session?.transcript.length]);

  // Drive the scripted playback.
  //
  // `playing` is derived, not stored: playback is running whenever the demo
  // has started and there are steps left. That avoids setting state from
  // inside the effect to stop itself, which cascades renders.
  const playing = running && !!session && stepIndex < scenario.steps.length;

  useEffect(() => {
    if (!playing) return;
    const step = scenario.steps[stepIndex];

    const id = setTimeout(() => {
      setSession((prev) =>
        prev
          ? handleUtterance(
              prev,
              step.customer,
              shop,
              catalogue,
              scenario.language,
              step,
            )
          : prev,
      );
      setStepIndex((i) => i + 1);
    }, STEP_MS);
    timer.current = id;

    return () => clearTimeout(id);
  }, [playing, stepIndex, scenario, shop, catalogue]);

  function play(scenarioKey: string) {
    if (timer.current) clearTimeout(timer.current);
    const next = SCENARIOS.find((s) => s.key === scenarioKey)!;
    const nextShop = DEMO_SHOPS.find((s) => s.shopId === next.shopId)!;
    runCount.current += 1;
    setKey(scenarioKey);
    setSession(startSession(nextShop, next.language, `demo-${runCount.current}`));
    setStepIndex(0);
    setAccepted(false);
    setRunning(true);
  }

  function restart() {
    if (timer.current) clearTimeout(timer.current);
    setSession(null);
    setStepIndex(0);
    setRunning(false);
    setAccepted(false);
  }

  const cart = session?.cart;
  const total = cart ? cartTotalPaise(cart) : 0;
  const finished = !!session && stepIndex >= scenario.steps.length;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <Card className="flex min-h-[380px] flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--color-sand-300)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5" />
            <span className="text-sm font-semibold">{shop.name}</span>
          </div>
          <StatusBadge tone={playing ? "active" : "neutral"}>
            {playing ? "Call in progress" : finished ? "Call ended" : "Ready"}
          </StatusBadge>
        </div>

        <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto p-4">
          {!session && (
            <div className="grid h-full place-items-center px-6 text-center">
              <div>
                <p className="text-sm text-[color:var(--color-ink-500)]">
                  Pick a call below and watch the order line handle it.
                </p>
                <p className="mt-1.5 text-xs text-[color:var(--color-ink-500)]/80">
                  The caller&apos;s lines are scripted. Every reply, every
                  product match and every rupee is computed live.
                </p>
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {session?.transcript.map((t, i) => (
              <motion.div
                key={`${i}-${t.at}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={t.speaker === "customer" ? "text-left" : "text-right"}
              >
                <span
                  className={`indic inline-block max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                    t.speaker === "customer"
                      ? "rounded-bl-sm bg-[color:var(--color-sand-200)]"
                      : "rounded-br-sm bg-[color:var(--color-forest-800)] text-[color:var(--color-sand-50)]"
                  }`}
                >
                  {t.text}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="border-t border-[color:var(--color-sand-300)] p-3">
          <div className="flex flex-wrap gap-2">
            {FEATURED.map((k) => {
              const s = SCENARIOS.find((x) => x.key === k)!;
              return (
                <button
                  key={k}
                  onClick={() => play(k)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    k === key && session
                      ? "border-[color:var(--color-forest-500)]/50 bg-[color:var(--color-forest-500)]/10"
                      : "border-[color:var(--color-sand-300)] hover:bg-[color:var(--color-sand-200)]"
                  }`}
                >
                  <Play className="mr-1 inline h-3 w-3" />
                  {s.label}
                </button>
              );
            })}
            {session && (
              <Button variant="ghost" size="sm" onClick={restart}>
                <RotateCcw className="h-3 w-3" />
                Reset
              </Button>
            )}
          </div>
          <p className="mt-2 text-xs text-[color:var(--color-ink-500)]">
            {scenario.teaches}
          </p>
        </div>
      </Card>

      {/* Live cart */}
      <Card className="flex flex-col p-4">
        <h3 className="text-sm font-semibold">Order being built</h3>

        {!cart || cart.items.length === 0 ? (
          <p className="mt-3 flex-1 text-sm text-[color:var(--color-ink-500)]">
            Nothing yet. Items appear only when they match a real catalogue
            entry that is in stock.
          </p>
        ) : (
          <>
            <ul className="mt-3 flex-1 space-y-2">
              <AnimatePresence initial={false}>
                {cart.items.map((line) => (
                  <motion.li
                    key={line.itemId}
                    layout
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex justify-between gap-2 text-sm"
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{line.itemName}</span>
                      <span className="tabular text-xs text-[color:var(--color-ink-500)]">
                        {line.quantity} {line.unit}
                      </span>
                    </span>
                    <span className="tabular shrink-0 font-medium">
                      {formatPaise(line.lineTotalPaise)}
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            <div className="mt-3 flex items-baseline justify-between border-t border-[color:var(--color-sand-300)] pt-3">
              <span className="text-sm font-medium">Total</span>
              <motion.span
                key={total}
                initial={{ scale: 1.15 }}
                animate={{ scale: 1 }}
                className="tabular text-xl font-bold text-[color:var(--color-forest-800)]"
              >
                {formatPaise(total)}
              </motion.span>
            </div>
          </>
        )}

        {session?.pendingCandidates && (
          <div className="mt-3 rounded-lg border border-dashed border-[color:var(--color-warn)]/50 bg-[color:var(--color-warn)]/[0.07] p-2.5">
            <p className="text-xs font-semibold">Agent asked instead of guessing</p>
            <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
              {session.pendingCandidates.map((c) => c.name).join(" · ")}
            </p>
          </div>
        )}

        {session?.escalated && (
          <div className="mt-3 rounded-lg bg-[color:var(--color-warn)]/10 p-2.5">
            <p className="text-xs leading-snug">{session.escalationReason}</p>
          </div>
        )}

        {finished && cart && cart.items.length > 0 && (
          <Button
            variant={accepted ? "outline" : "accent"}
            className="mt-4 w-full"
            disabled={accepted}
            onClick={() => setAccepted(true)}
          >
            {accepted ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Accepted — customer notified
              </>
            ) : (
              "Accept as the shop owner"
            )}
          </Button>
        )}

        <p className="mt-3 text-xs text-[color:var(--color-ink-500)]">
          Simulated call. No telephony or speech provider is connected.
        </p>
      </Card>
    </div>
  );
}
