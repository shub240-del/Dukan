/**
 * Public landing page (spec §15-§21).
 *
 * Phase 1 ships the narrative spine: hero with a live product preview, the
 * problem, before/after, the solution workflow, and an honest status note.
 * Sections 22-33 (voice demo embed, AI modules, architecture, ROI calculator,
 * business model, competitive table) land in later phases.
 */

import Link from "next/link";
import {
  PhoneOff,
  NotebookPen,
  Languages,
  UserMinus,
  ArrowRight,
} from "lucide-react";
import { Nav } from "@/components/landing/Nav";
import { HeroPreview } from "@/components/landing/HeroPreview";
import { LiveDemo } from "@/components/landing/LiveDemo";
import { RoiCalculator } from "@/components/landing/RoiCalculator";
import { Architecture } from "@/components/landing/Architecture";
import { BusinessModel } from "@/components/landing/BusinessModel";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DukaanLineWordmark } from "@/components/brand/Logo";

const PROBLEM_CARDS = [
  {
    icon: PhoneOff,
    title: "Unanswered calls",
    body: "Between 5 and 9 PM the counter is full. The phone rings through, and nobody is free to reach it.",
  },
  {
    icon: NotebookPen,
    title: "Unstructured orders",
    body: "The orders that do get answered live in a notebook, or in the owner's memory until closing time.",
  },
  {
    icon: Languages,
    title: "Language barriers",
    body: "Customers order in Tamil, Hindi and code-mixed speech, with local names and informal quantities.",
  },
  {
    icon: UserMinus,
    title: "Lost repeat business",
    body: "A regular who cannot get through twice starts calling the shop down the road instead.",
  },
];

const WORKFLOW = [
  { step: "Customer calls", detail: "An ordinary phone call. No app." },
  { step: "Call forwards", detail: "Only when nobody at the shop picks up." },
  { step: "Agent answers", detail: "In the caller's own language." },
  { step: "Catalogue search", detail: "Only real items, with real prices." },
  { step: "Order built", detail: "Totals calculated by code, not by a model." },
  { step: "Customer confirms", detail: "Read back, item by item." },
  { step: "Owner reviews", detail: "Accept, or ask for a callback." },
  { step: "Customer notified", detail: "Only after the owner accepts." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <Nav />

      {/* ---------------------------------------------------------------- */}
      {/* Hero                                                              */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-5 pt-14 pb-20 sm:pt-20">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--color-saffron-600)]">
          Scaler × Wispr Flow · India Runs on Voice
        </p>

        <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-6xl">
          Your shop is busy.
          <br />
          Your phone shouldn&apos;t be.
        </h1>

        <p className="mt-5 max-w-2xl text-lg text-[color:var(--color-ink-500)]">
          DukaanLine answers the calls your shop cannot, understands customer
          orders in their own language, and delivers ready-to-accept orders
          directly to you.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 rounded-lg bg-[color:var(--color-saffron-500)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[color:var(--color-saffron-600)]"
          >
            Explore Dashboard
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <a
            href="#how"
            className="rounded-lg border border-[color:var(--color-sand-300)] px-5 py-3 text-sm font-semibold transition-colors hover:bg-[color:var(--color-sand-200)]"
          >
            See how it works
          </a>
        </div>

        <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[color:var(--color-ink-500)]">
          {[
            "Regional-language voice",
            "No customer app required",
            "Catalogue-grounded orders",
            "Owner-controlled acceptance",
          ].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-[color:var(--color-saffron-500)]" />
              {t}
            </li>
          ))}
        </ul>

        <div className="mt-12">
          <HeroPreview />
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Problem                                                           */}
      {/* ---------------------------------------------------------------- */}
      <section
        id="problem"
        className="border-y border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)]"
      >
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">
            A missed call can become a lost customer.
          </h2>
          <p className="mt-4 max-w-2xl text-[color:var(--color-ink-500)]">
            A sweet shop in T. Nagar during Diwali week. A water supplier in
            May. A pharmacy at nine at night. The phone rings while both hands
            are busy, and the order quietly becomes somebody else&apos;s.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROBLEM_CARDS.map(({ icon: Icon, title, body }) => (
              <Card key={title} className="p-5">
                <Icon
                  className="h-5 w-5 text-[color:var(--color-saffron-600)]"
                  aria-hidden
                />
                <h3 className="mt-3.5 font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--color-ink-500)]">
                  {body}
                </p>
              </Card>
            ))}
          </div>

          <p className="mt-6 text-xs text-[color:var(--color-ink-500)]">
            Illustrative examples. We do not publish national estimates of
            missed orders, because we have not measured any.
          </p>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Before / after                                                    */}
      {/* ---------------------------------------------------------------- */}
      <section id="solution" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">
          Every incoming call becomes an opportunity.
        </h2>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <Card className="border-dashed p-6">
            <StatusBadge tone="err">Before</StatusBadge>
            <p className="mt-4 text-lg font-medium">
              &ldquo;Customer called. Nobody answered. No order recorded.&rdquo;
            </p>
            <ul className="mt-5 space-y-2 text-sm text-[color:var(--color-ink-500)]">
              {[
                "Unanswered phone calls",
                "Customers repeat their orders",
                "Manual price calculations",
                "Forgotten addresses",
                "No visibility into missed demand",
              ].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[color:var(--color-err)]" />
                  {t}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="border-[color:var(--color-forest-500)]/30 bg-[color:var(--color-forest-500)]/[0.04] p-6">
            <StatusBadge tone="ok">With DukaanLine</StatusBadge>
            <p className="mt-4 text-lg font-medium">
              &ldquo;Customer called. The order line captured a &#8377;560
              pickup order. Owner accepted.&rdquo;
            </p>
            <ul className="mt-5 space-y-2 text-sm text-[color:var(--color-ink-500)]">
              {[
                "Unanswered calls handled where forwarding is configured",
                "Natural regional-language conversations",
                "Catalogue-grounded prices",
                "Structured customer details",
                "Owner approval before anything is promised",
              ].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[color:var(--color-forest-500)]" />
                  {t}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* How it works                                                      */}
      {/* ---------------------------------------------------------------- */}
      {/* ---------------------------------------------------------------- */}
      {/* Live demo                                                         */}
      {/* ---------------------------------------------------------------- */}
      <section
        id="demo"
        className="border-y border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)]"
      >
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-bold sm:text-4xl">
            Watch it take an order.
          </h2>
          <p className="mt-4 max-w-2xl text-[color:var(--color-ink-500)]">
            Four calls, including the two that matter most: the one where the
            agent refuses to guess between two similar sweets, and the one
            where it refuses to recommend a medicine.
          </p>
          <div className="mt-8">
            <LiveDemo />
          </div>
        </div>
      </section>

      <section
        id="how"
        className="border-y border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)]"
      >
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-bold sm:text-4xl">
            One phone call. One complete order.
          </h2>
          <p className="mt-4 max-w-2xl text-[color:var(--color-ink-500)]">
            The agent captures and validates. The shop owner decides. Those are
            two different events, and the customer is never told an order is
            confirmed before the second one happens.
          </p>

          <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW.map(({ step, detail }, i) => (
              <li
                key={step}
                className="rounded-xl border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] p-4"
              >
                <span className="tabular text-xs font-bold text-[color:var(--color-saffron-600)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-1.5 text-sm font-semibold">{step}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[color:var(--color-ink-500)]">
                  {detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Impact / honesty                                                  */}
      {/* ---------------------------------------------------------------- */}
      {/* ---------------------------------------------------------------- */}
      {/* Architecture                                                      */}
      {/* ---------------------------------------------------------------- */}
      <section id="architecture" className="mx-auto max-w-5xl px-5 py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">
          What happens between the ring and the receipt.
        </h2>
        <p className="mt-4 max-w-2xl text-[color:var(--color-ink-500)]">
          Each layer carries its real status. Nothing on this diagram claims
          to be connected when it is not.
        </p>
        <div className="mt-8">
          <Architecture />
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* ROI                                                               */}
      {/* ---------------------------------------------------------------- */}
      <section
        id="roi"
        className="border-y border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)]"
      >
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-bold sm:text-4xl">
            What is a missed call worth?
          </h2>
          <p className="mt-4 max-w-2xl text-[color:var(--color-ink-500)]">
            Move the sliders to your own shop&apos;s numbers. We do not claim
            to know them.
          </p>
          <div className="mt-8">
            <RoiCalculator />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Business model                                                    */}
      {/* ---------------------------------------------------------------- */}
      <section id="business" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">
          How it would make money.
        </h2>
        <p className="mt-4 max-w-2xl text-[color:var(--color-ink-500)]">
          Free for the caller. The shop pays, because the shop is the one
          recovering the order.
        </p>
        <div className="mt-8">
          <BusinessModel />
        </div>
      </section>

      <section id="impact" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">
          Small shops deserve reliable customer infrastructure.
        </h2>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              h: "Recover unanswered calls",
              p: "Give the shop a way to respond when nobody is free to pick up.",
            },
            {
              h: "Reduce order ambiguity",
              p: "A structured record with quantities, units and a verified total.",
            },
            {
              h: "Keep the owner in control",
              p: "Nothing is promised to a customer until the owner accepts it.",
            },
          ].map(({ h, p }) => (
            <Card key={h} className="p-5">
              <h3 className="font-semibold">{h}</h3>
              <p className="mt-1.5 text-sm text-[color:var(--color-ink-500)]">
                {p}
              </p>
            </Card>
          ))}
        </div>

        <Card className="mt-8 border-[color:var(--color-warn)]/30 bg-[color:var(--color-warn)]/[0.06] p-5">
          <StatusBadge tone="warn">Build status</StatusBadge>
          <p className="mt-3 text-sm leading-relaxed">
            This is a hackathon build in progress. The order engine, catalogue
            search and quantity handling are implemented and tested. Telephony,
            WhatsApp, Google Sheets and the live voice providers are{" "}
            <strong>not connected</strong> — the voice experience runs as a
            clearly labelled simulation. Nothing in this product reports a live
            integration it does not have.
          </p>
        </Card>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Footer                                                            */}
      {/* ---------------------------------------------------------------- */}
      <footer className="border-t border-[color:var(--color-sand-300)] bg-[color:var(--color-forest-900)] text-[color:var(--color-sand-100)]">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <div className="flex flex-wrap items-start justify-between gap-8">
            <div>
              <div className="[&_span]:!text-[color:var(--color-sand-50)]">
                <DukaanLineWordmark size={28} />
              </div>
              <p className="mt-3 max-w-sm text-sm text-[color:var(--color-sand-200)]/70">
                Keep serving your customers. We&apos;ll handle the ringing
                phone.
              </p>
            </div>
            <dl className="grid gap-x-10 gap-y-1 text-sm sm:grid-cols-2">
              <dt className="text-[color:var(--color-sand-200)]/60">Event</dt>
              <dd>Scaler × Wispr Flow</dd>
              <dt className="text-[color:var(--color-sand-200)]/60">Theme</dt>
              <dd>India Runs on Voice</dd>
              <dt className="text-[color:var(--color-sand-200)]/60">Track</dt>
              <dd>04 · Small Business</dd>
            </dl>
          </div>
          <p className="mt-10 border-t border-[color:var(--color-sand-200)]/15 pt-6 text-xs text-[color:var(--color-sand-200)]/50">
            Screens and figures are illustrative. Demo prices are not verified
            retail prices.
          </p>
        </div>
      </footer>
    </div>
  );
}
