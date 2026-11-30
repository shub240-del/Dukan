# DukaanLine AI

**Never Miss a Customer. Never Miss an Order.**

Your shop's AI phone assistant, even during the busiest hours.

Built for **Scaler × Wispr Flow — India Runs on Voice**, Track 04: Small Business.

---

## The problem

Neighbourhood sweet shops, pharmacies, grocery stores and water can suppliers
take a large share of their orders by phone. Between 5 and 9 PM the owner is
at the counter, staff are occupied, and the phone rings through. The customer
calls the next shop. The order is gone, and the owner never learns it existed.

## What this does

DukaanLine answers the calls the shop cannot, understands the order in the
caller's own language, checks the shop's actual catalogue, calculates the
total in code, reads it back for confirmation, and delivers a structured
order to the owner — who decides whether to accept it.

```
Customer calls -> nobody free -> forwards to DukaanLine
  -> regional-language conversation -> catalogue search
  -> validated cart -> deterministic total -> customer confirms
  -> owner reviews -> owner accepts -> customer notified
```

## Four product promises

1. **Every call acknowledged.**
2. **Every order understood.**
3. **Every price verified.** Totals come from the order engine, never from a
   language model.
4. **Every decision in the owner's hands.** The AI captures; the owner accepts.

---

## Quick start

### With Docker (one command)

```bash
docker compose up --build    # http://localhost:3000
```

### With Node directly

```bash
npm install
npm run dev                  # http://localhost:3000
```

No API keys needed, either way. There is no `.env` file to create: every
live integration is disabled by default, the providers fall back to their
mocks, and the app runs fully in demo mode with seeded shops, catalogues,
orders and calls. Copy `.env.example` to `.env.local` only when you have
real credentials to add.

### Routes

| Route | What it is |
|---|---|
| `/` | Landing page with a live product preview |
| `/app` | Shop owner dashboard overview |

### Verify the build

```bash
npm run verify       # typecheck + lint + 73 tests + production build
```

Individually:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

---

## Architecture notes

**Money is integer paise, everywhere.** There is no float and no numeric money
column. `src/lib/money` is the only place arithmetic on money happens, and the
rounding policy is documented at the top of that file.

**The model never prices anything.** The voice agent may call `search_menu`,
`add_item` and `get_cart`, but the authoritative total comes from
`src/features/cart/engine.ts`. This is the difference between a demo and
something a shop could use.

**The engine refuses rather than guesses.** Ambiguous product, fractional
water can, out-of-stock item, out-of-area delivery — each returns a typed
failure with a sentence the agent can say, not a best guess. A wrong guess on
a phone order becomes a wrong delivery to a real house.

**Confirmation is versioned.** Any material change to a cart bumps its version
and invalidates a prior confirmation. You cannot confirm a cart and then
quietly add to it.

**Prices are snapshotted at add time.** If the catalogue changes mid-call, the
price the customer was quoted stands, and the owner is shown the drift.

**Provider adapters are interfaces, not SDK calls.** Nothing in the business
logic knows which speech vendor is in use. An unconfigured provider reports
`not_configured` and the UI says so — no integration ever claims to be live
when it isn't.

```
src/
  lib/money         integer-paise arithmetic, formatting
  lib/quantities    spoken quantity -> validated number
  lib/search        deterministic catalogue search
  features/cart     the order engine
  providers/        contracts + mock + wispr placeholder
  data/             seeded shops, catalogue, orders, calls
  components/       brand, landing, layout, ui
supabase/migrations schema with RLS
tests/unit          73 tests
```

---

## Integration status

Honest by policy (spec §91). Nothing here is marked integrated unless its
adapter is implemented and tested.

| Provider | Purpose | Status |
|---|---|---|
| Wispr Flow | STT / TTS | **Placeholder** — API contract not supplied |
| Warp | Speech-to-speech agent | Not implemented (Phase 2/3) |
| Evon | LLM, aliases, wording | Not implemented (Phase 2) |
| Exotel | Inbound call routing | Not implemented (Phase 3) |
| Google Sheets | Catalogue source | Simulated with seed data |
| Supabase | Database, auth, RLS | Migrations written, not yet run |
| WhatsApp Cloud | Owner notification | Not implemented (Phase 4) |

See `docs/PROJECT_STATUS.md` for the full breakdown and
`src/providers/wispr/index.ts` for exactly what the Wispr adapter needs.

---

## Testing

73 unit tests covering the deterministic core, including the numbered
scenarios from the build spec:

- Two water cans = ₹100
- 0.25 kg Mysore Pak + 0.5 kg Kaju Katli = ₹560
- Quantity change 0.5 kg → 0.25 kg = ₹200, and the prior confirmation drops
- Rasmalai (out of stock) is never silently added
- "kaju" is ambiguous and the agent must ask
- A mid-call price change does not move the quoted total

```bash
npm run test
```

---

## Known limitations

- Voice is simulated. The mock TTS returns an empty buffer rather than a
  prerecorded clip, because playing a recording and calling it a live AI voice
  would be a false claim.
- `/app` has no authentication yet.
- Fonts load via stylesheet link so the production build works offline. See
  `src/app/layout.tsx`.

Demo prices are illustrative and are not verified retail prices. Pharmacy
items are synthetic and their prescription flags are not verified regulatory
classifications.
