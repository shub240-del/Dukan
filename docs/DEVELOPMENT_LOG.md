# DEVELOPMENT LOG

## Phase 0 + Phase 1 — 25 Nov 2026

### Environment

| Item | Value |
|---|---|
| OS | Linux x86_64 |
| Shell | /bin/bash |
| Node | v22.23.5 |
| npm | 10.9.9 |
| Git | 2.43.0 |

Workspace was empty; no existing project was overwritten.

Note: built in a cloud workspace, not the Antigravity environment named in
the spec. The project is self-contained and transfers as-is.

### Commands run

| Command | Purpose |
|---|---|
| `npx create-next-app@latest dukaanline-ai --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-turbopack --use-npm --skip-install` | Scaffold. `--skip-install` so dependency versions could be reviewed before install. |
| `npm install zustand zod react-hook-form @hookform/resolvers framer-motion lucide-react recharts date-fns sonner clsx tailwind-merge @supabase/supabase-js` | Runtime dependencies. |
| `npm install -D @types/node@^22` | Resolve a real peer conflict (below). |
| `npm install -D vitest @tailwindcss/postcss` | Test runner and Tailwind v4 PostCSS plugin. |
| `npx vitest run` | 73 tests. |
| `npx tsc --noEmit` | Typecheck. |
| `npx eslint src tests --max-warnings=0` | Lint. |
| `npx next build` | Production build. |

Resulting versions: Next 16.4.6, React 19.3.0, Tailwind 4.3.3, TypeScript 5,
Vitest 5.1.2. Zero npm vulnerabilities.

### Problems encountered and how they were resolved

**1. Peer dependency conflict on install of vitest.**
`vitest@5.1.2` requires `@types/node@^22 || >=24`; the scaffold pinned `^20`.
Resolved by bumping `@types/node` to `^22`, which matches the actual Node 22
runtime — rather than `--legacy-peer-deps`, which would have hidden a real
mismatch.

**2. `require()` in an ESM test file.**
`tests/unit/cart.test.ts` used `require("@/data/demo-catalogue")`, which does
not resolve the path alias under Vitest's ESM loader. One test failed.
Resolved by importing `PHARMACY_CATALOGUE` at the top of the file. My error,
caught by running the tests before building anything on top of them.

**3. Production build failed fetching Google Fonts.**
`next/font/google` downloads font files at build time. The build environment
has no network access to `fonts.googleapis.com`, so the build failed.
Resolved by loading Inter and Manrope through a stylesheet link in the root
layout instead. This also makes the build work offline and in CI generally.
The CSS variable names are unchanged, so switching back to `next/font/google`
on a networked machine is a two-line edit — documented in `src/app/layout.tsx`.

**4. Non-deterministic value during prerender.**
`createCart()` called `new Date()`, and `HeroPreview` builds a cart during
render. Next 16 correctly flagged this as an unstable value in a Client
Component. Resolved by making `createdAt` an injectable parameter with a
default. This is better for the module anyway: a cart engine whose contract is
determinism should not read the ambient clock, and tests can now pin time.

**5. ESLint config rewrite broke resolution.**
I replaced `eslint.config.mjs` with a FlatCompat version; `next/typescript`
failed to resolve and ESLint crashed. Resolved by restoring the scaffolded
config from git and appending only the rule override needed.

### Architecture decisions

**Money as integer paise, with injectable rounding.** Spec §53 forbids the
model from computing totals. Enforced structurally: money arithmetic exists
only in `src/lib/money`, quantities are scaled to integers before multiplying,
and the rounding policy is written down. `lineTotalPaise(10000, 0.1 + 0.2)`
returning exactly 3000 is a test, not a hope.

**Typed refusals rather than optimistic defaults.** Every engine function
returns a discriminated union carrying a `code` and a customer-facing
`message`. Ambiguity, out-of-stock and bad quantities are first-class results,
not exceptions or silent fallbacks.

**Confirmation as a version number, not a boolean.** `confirmedVersion` must
equal the current `version`. This makes "customer confirmed, then changed
their mind, then we placed the original order" structurally impossible rather
than something a reviewer has to spot.

**Provider adapters behind interfaces.** `src/providers/contracts/speech.ts`
defines STT and TTS. The Wispr adapter implements them and returns
`contract_unknown` everywhere. Filling it in later touches one file.

**Disabled nav items instead of dead links.** Unbuilt dashboard routes render
as disabled, labelled "soon", rather than as links to 404s — spec §91 and §99
rule 33.

### Deferred deliberately

Spec §94 Phase 1 also lists a simulated Google Sheets editor, a catalogue sync
interface and Zustand demo-state persistence. Those are coupled to the
catalogue page and the voice lab, which are Phase 2 work; building the UI
shells now would have meant screens with nothing behind them. The underlying
search, cart and validation they depend on are complete and tested.
