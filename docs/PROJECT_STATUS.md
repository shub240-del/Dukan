# PROJECT STATUS

Last updated: 26 Nov 2026 — Phase 2 (full interactive demo).

Labels are the ones spec §96 requires. Nothing is marked higher than it has
earned.

---

## Verification actually run

```
npm run verify          -> exit 0
  TypeScript            clean
  ESLint                0 errors, 0 warnings
  Tests                 122 passed (7 files)
  Production build      succeeded, 16 routes

Headless Chrome checks (run during development, not committed)
  12/12 routes          render real content, 0 console errors
  21/21 flow checks     pass end to end
```

The flow checks drove the real UI: run a Tamil call in the voice laboratory,
watch the cart reach ₹560, create the order, open it, accept it, confirm the
customer message appeared only after acceptance, toggle stock, run a sync,
check the charts drew, use the command palette, and confirm the dashboard
order count moved 12 → 13. Then the same at a 390px viewport.

---

## Implemented and tested

### Deterministic core (unchanged from Phase 1, still green)

| Area | Evidence |
|---|---|
| Integer-paise money engine, half-up rounding | `tests/unit/money.test.ts` |
| Quantity normalization (kaal/arai/aadha/dedh/dhai, Tamil + Hindi + English) | `tests/unit/quantities.test.ts` |
| Refuses fractional quantities on discrete units | same |
| Catalogue search, Tamil + Devanagari aliases, controlled fuzzy | `tests/unit/search.test.ts` |
| Cart engine, price snapshotting, versioned confirmation | `tests/unit/cart.test.ts` |
| Dashboard metrics reconcile with records | `tests/unit/metrics.test.ts` |

### Conversation engine (new)

`src/features/conversation/engine.ts` — 36 tests in
`tests/unit/conversation.test.ts`. The caller's lines are scripted; every
agent response is computed by the order engine.

- Multi-item utterances resolve in one turn
- Forms of address ("Anna", "Bhaiya") are not treated as products
- Ambiguity returns candidates and asks
- Out-of-stock is stated, never substituted
- Medical advice is refused with no medicine named and no dosage
- Shop enquiries answer without creating an order
- Free-typed input works with no script, by inferred intent

### Every route is live

| Route | What works |
|---|---|
| `/` | Hero preview, embedded live demo, architecture, ROI calculator, pricing, comparison |
| `/app` | Metrics from live state, orders needing action, intelligence cards |
| `/app/voice-agent` | Voice laboratory + agent configuration |
| `/app/calls` | Call list, filters, drawer with transcript and tool log |
| `/app/orders` | Tabs, search, type filter, CSV export, inline actions |
| `/app/orders/[id]` | Items, timeline, safety flags, price drift, communication |
| `/app/catalogue` | Edit, add, stock toggle, alias collisions, sync with history |
| `/app/customers` | Derived from orders, drawer with history |
| `/app/messages` | Owner and customer inboxes, accept from the message |
| `/app/analytics` | Six charts, table view, metric definitions, CSV export |
| `/app/integrations` | Honest status per provider, real health check |
| `/app/settings` | Four tabs, settings that actually change behaviour |

Shared state lives in `src/stores/demo-store.ts` and persists per browser.
The order state machine rejects illegal transitions and only offers legal ones.

### Chart palette

The brand colours fail accessibility as data colours — forest-800 sits below
the lightness band and both greens fall under the chroma floor, so as adjacent
fills they read grey. `src/lib/chart-palette.ts` holds four re-stepped hues
that pass all six checks (worst adjacent pair ΔE 9.4 protan, 25.4 normal
vision, all ≥ 3:1 against the surface).

---

## Implemented but not verified

- **Supabase schema** (`supabase/migrations/0001_init.sql`). RLS default-deny
  and the `accepted_requires_confirmation` constraint are written but have
  **not been run against a live Postgres**.

---

## Simulated

- **Speech providers** — mock STT/TTS, every result carries `simulated: true`.
- **Telephony** — no calls are forwarded; sessions come from the laboratory.
- **WhatsApp** — message bodies are rendered and shown; nothing is delivered.
  Status is never "delivered", because no provider confirmed anything.
- **Google Sheets** — the in-app catalogue is the source of truth.
- **Persistence** — browser localStorage, not a database.

---

## Blocked by documentation

- **Wispr Flow STT/TTS** (`src/providers/wispr/index.ts`). The adapter
  implements the full interface; every method returns `contract_unknown`.
  The checklist of what is needed is at the top of that file.

  Worth repeating: Wispr Flow is a dictation product that types speech
  wherever the cursor is — the tool you build *with*. If no server-side API
  exists, this adapter takes any other provider's credentials unchanged.

- **Warp**, **Evon** — no adapters written.

## Blocked by credentials

- **Exotel** telephony, **WhatsApp Business Cloud**. Templates are drafted and
  visible in Messages but **not submitted to Meta and not approved**.

---

## Not in MVP

Payments, delivery tracking, POS replacement, inventory procurement,
multi-warehouse, enterprise CRM, accounting, autonomous medicine
recommendation, AI prescription verification.

---

## Known limitations

1. **No authentication.** `/app` is open. Supabase Auth lands with the
   database wiring.
2. **The mock TTS returns an empty buffer**, so there is no audio to play.
   Deliberate: a prerecorded clip presented as a live AI voice would be the
   false claim §91 forbids.
3. **State is per browser.** Clearing site data resets the demo. Two devices
   do not share state.
4. **The dashboard is not prerendered** (`instant = false` on its layout).
   Its data is client-side and its navigation depends on the current path, so
   there is no useful static HTML to generate.
5. **Fonts are self-hosted from npm** (`@fontsource*`) rather than
   `next/font/google`, so builds work without network access. Same files,
   same CSS variables.
