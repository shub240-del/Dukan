# PROJECT STATUS

Last updated: 25 Nov 2026, end of Phase 1.

Labels used here are the ones the spec (§96) requires. Nothing is marked
higher than it has earned.

---

## Implemented and tested

Verified by `npm run verify` — 73 unit tests, TypeScript clean, ESLint clean
with zero warnings, production build succeeds.

| Area | What works | Evidence |
|---|---|---|
| Money engine | Integer-paise arithmetic, half-up rounding, Indian number formatting | `tests/unit/money.test.ts` — 17 tests |
| Quantity normalization | kaal / arai / mukkal / aadha / pauna / dedh / dhai / sawa, Tamil + Hindi + English counting words, digits, `1/2` forms | `tests/unit/quantities.test.ts` — 19 tests |
| Unit discipline | Refuses fractional quantities on discrete units (no half water cans); enforces step multiples and max quantity | `quantities.test.ts` |
| Catalogue search | Exact / alias / prefix / token / controlled-fuzzy matching; Tamil and Devanagari script aliases; filler-word stripping | `tests/unit/search.test.ts` — 15 tests |
| Ambiguity refusal | `kaju` returns both Kaju Katli and Kaju Roll and is flagged ambiguous rather than auto-selected | `search.test.ts`, `cart.test.ts` |
| Out-of-stock honesty | Unavailable items are returned, not hidden, and never silently substituted | `search.test.ts`, `cart.test.ts` |
| Cart engine | add / remove / update / clear / set delivery / confirm / validate | `tests/unit/cart.test.ts` — 22 tests |
| Price snapshotting | Mid-call catalogue price change does not move a quoted total; drift is reported to the owner | `cart.test.ts` "Test 12" |
| Confirmation versioning | Any material change invalidates a prior confirmation | `cart.test.ts` "confirmation discipline" |
| Delivery validation | Out-of-area delivery refused; pickup needs no address | `cart.test.ts` "Test 10" |
| Safety flags | prescription_required, unusual_quantity, below_minimum_order, ambiguous_delivery | `cart.test.ts` "validateCart" |
| Landing page | Hero with live product preview, problem, before/after, workflow, impact, footer | `/` |
| Dashboard overview | Metrics derived from seed records, recent orders, missed-demand insight | `/app` |
| Brand system | Design tokens, custom SVG mark and wordmark, status badges | `globals.css`, `src/components/brand` |

Spec §92 scenario coverage: tests 1–12 pass. Tests 13–15 (medical advice
refusal, prescription review, shop-timings enquiry) need the conversation
layer and are scheduled for Phase 2.

---

## Implemented but not verified

- **Supabase schema** (`supabase/migrations/0001_init.sql`). The SQL is
  written, including RLS policies and the
  `accepted_requires_confirmation` constraint, but it has **not been run
  against a live Postgres instance**. It is unverified until it migrates
  cleanly.

---

## Simulated

- **Speech providers.** `src/providers/mock/speech.ts` stands in for STT and
  TTS. Every result carries `simulated: true`, and the UI labels it.
- **Google Sheets catalogue.** Seed data in `src/data/demo-catalogue.ts`
  stands in for a synced sheet.

---

## Blocked by documentation

- **Wispr Flow STT/TTS** (`src/providers/wispr/index.ts`). Adapter exists and
  implements the full interface; every method returns `contract_unknown`. The
  checklist of what is needed is at the top of that file.

  Note worth raising: Wispr Flow is a dictation product that types speech
  wherever the cursor is — the tool you build *with*, which is not the same
  as a server-side API you build *on*. If no public API exists, this adapter
  takes any other provider's credentials without changes elsewhere.

- **Warp** (speech-to-speech) — no adapter written. Phase 2/3.
- **Evon** (LLM, alias generation, message wording) — no adapter. Phase 2.

## Blocked by credentials

- **Exotel** telephony — Phase 3.
- **WhatsApp Business Cloud** — Phase 4. Templates are drafted in the spec but
  **not submitted to Meta and not approved**.

---

## Planned (not started)

Landing sections §22–§33 (interactive voice demo embed, AI module cards,
architecture diagram, ROI calculator, business model, competitive table);
dashboard routes `/app/calls`, `/app/orders`, `/app/catalogue`,
`/app/voice-agent`, `/app/customers`, `/app/messages`, `/app/analytics`,
`/app/integrations`, `/app/settings`; order state machine persistence;
Zustand demo store; Playwright e2e.

Sidebar entries for unbuilt routes are rendered **disabled and labelled
"soon"** rather than as links that go nowhere.

---

## Not in MVP

Payments, delivery tracking, POS replacement, inventory procurement,
multi-warehouse, enterprise CRM, accounting, autonomous medicine
recommendation, AI prescription verification.

---

## Known limitations

1. The mock TTS returns an empty audio buffer rather than a prerecorded clip,
   so there is no sound to play. That is deliberate (§22): a prerecorded file
   presented as a live AI voice would be a false claim.
2. Fonts load via stylesheet link rather than `next/font/google`, so the
   production build does not need network access. See the comment in
   `src/app/layout.tsx` for how to switch back.
3. No authentication yet — `/app` is open. Supabase Auth lands with the
   database wiring in Phase 4.
