@AGENTS.md

# Aurora — architecture notes for Claude

Personal finance app. Next.js 16 (App Router) + React 19 + TS, Tailwind v4 + shadcn/ui (New York), TanStack Query, Drizzle + better-sqlite3. Single-user, local, private. Mirrors the sibling `stock-tracker` conventions.

## Commands
```bash
npm run dev            # http://localhost:3000
npm run build          # production build
npx drizzle-kit push   # apply schema changes (no migration files)
npm run seed           # regenerate ~2yr NZ demo data (wipes + rebuilds)
npm run seed:categories # seed ONLY categories + rules (no wipe, no demo data); re-categorizes uncategorized txns. Use on real-data installs / when the category list is empty.
npm run snapshot       # recompute derived state (transfers/recurring/anomaly/snapshots)
npm run set-password   # lock the app (writes AUTH_SECRET to .env.local)
```

## Money
Stored as **signed integer cents** (− = expense). Never use floats for money. All display goes through `formatCurrency` / `formatCompact` in `src/lib/utils.ts`.

## Data flow
`Client (TanStack hooks in src/hooks/use-aurora.ts) → API route handlers (src/app/api/*) → src/lib/finance/aggregate.ts → Drizzle → SQLite (data/db.sqlite)`.
- API routes are thin; **all aggregation lives in `aggregate.ts`** and returns DTOs from `src/lib/finance/dto.ts` (types-only, shared client+server).
- Data GET routes set `export const dynamic = "force-dynamic"` so the build never touches the DB.
- DB connection is a **lazy Proxy** in `src/lib/db.ts` (avoids SQLITE_BUSY at build).

## The source-adapter seam (important)
All transactions enter through `SourceAdapter` (`src/lib/sources/types.ts`). The ANZ / Revolut / Dosh CSV adapters and the future Akahu live adapter all emit `NormalizedTransaction[]`; nothing downstream branches on source. To add a source: add it to `SOURCES` in `schema.ts` (SQLite text enums are type-only — no `drizzle-kit push` needed), write the adapter, register it in `sources/registry.ts` (`ADAPTERS` + `CSV_SOURCES`). Dosh (`dosh_csv`) is a NZD wallet — its adapter auto-detects columns (signed `Amount` or Money In/Out split) and infers sign from a direction/Type column for wallet-style exports. To add Akahu: implement the adapter + a sync route — **no schema/pipeline changes**. CSV import pipeline: `commitImport` in `src/lib/finance/import-service.ts` (parse → hash-dedupe → categorize → insert → `recomputeDerived`).

## Pure finance engines (`src/lib/finance/`, DB-agnostic)
`categorize` (rules + learning), `recurring`, `anomaly`, `forecast`, `transfers`, `snapshots`, `stats`. These are imported by both API routes (`@/lib/...`) and tsx scripts (relative `../src/lib/...`) — so **keep `src/lib/` internal imports relative**, never `@/`, or the scripts break under tsx.

## Investments
Read-only from the sibling **stock-tracker** SQLite DB (`src/lib/investments/source.ts`) — Sharesies has no API. Reads `portfolio_snapshots` (value-over-time) + `holding_snapshots` (per-ticker value/cost); stock-tracker stores **dollars**, converted to cents on read. **Currency (June 2026):** stock-tracker now FX-normalizes each snapshot into a base/reporting currency (default NZD) and stamps it on `portfolio_snapshots.base_currency` (`null` = legacy pre-FX rows — raw mixed-native sums). Aurora reads that stamp and exposes `baseCurrency` + `inBaseCurrency` on `InvestmentsDTO`. Aurora reports in NZD, so it only folds an **NZD-compatible** portfolio (`base_currency` NZD or legacy null) into net worth; a foreign reporting currency is shown on `/investments` in that currency (via a per-currency `makeMoney` formatter) behind an amber notice and **excluded from net worth** (Aurora has no FX provider of its own). `history` is filtered to null-or-NZD rows so the net-worth line never jumps between reporting currencies (mirrors stock-tracker's own history route). The column is read **defensively** (a `PRAGMA table_info` check) so older stock-tracker DBs without it still load. Note stock-tracker runs **WAL mode** — Aurora's readonly connection reads the WAL fine, but a plain file copy of its DB misses the `-wal` sidecar. Path: env `STOCK_TRACKER_DB` else `../stock-tracker/data/db.sqlite`. Resilient: missing DB → `{ available: false }` and the page shows an empty state. The portfolio value is merged into net worth (current + historical series + composition) inside `getDashboard`/the accounts net-worth builder via `investmentValueAt` carry-forward, **gated on `inBaseCurrency`**.

## PWA
Installable / standalone. `app/manifest.ts` → `/manifest.webmanifest`; install metadata + `viewport` (themeColor `#06060d`, `viewportFit: "cover"`) live in `app/layout.tsx`; safe-area insets via `env(safe-area-inset-*)` (body top, app `<main>` bottom). Icons generated from one vector source by `scripts/generate-icons.ts` (`npm run icons`) → `public/icons/*` + `src/app/icon.svg`. Service worker `public/sw.js` is registered **production-only** by `src/components/pwa/pwa.tsx` (which also renders the iOS install hint): app-shell + static assets cached, **`/api/*` never cached** (no stale balances), navigations fall back to `/offline`. `next.config.ts headers()` sets the `/sw.js` content-type + no-cache. **Auth-gate caveat:** `src/proxy.ts` must keep `/manifest.webmanifest`, `/sw.js`, `/icon.svg`, `/icons`, `/offline` public (both `PUBLIC_PATHS` and the matcher) or install breaks when locked.

## Conventions
- TanStack mutations invalidate connected query keys (see `use-aurora.ts`).
- Re-categorizing a txn with `applyToMerchant` upserts a user `merchant_exact` rule (learning).
- Transfers are excluded from income/expense/spending. A txn counts as a transfer if the matcher paired it (`isTransfer`) **or** it's in the `transfers` category — `loadCore()` folds the category into the in-memory `isTransfer` flag so every aggregation skips it without per-site changes (the SQL-based transactions list applies the same OR explicitly). Moving a txn in/out of `transfers` invalidates `cashflow` too.
- Auth: open until `AUTH_SECRET` is set; `src/proxy.ts` gates everything when locked.
- Holographic UI primitives in `src/components/holo/`; charts in `src/components/charts/` (Recharts v3 + custom SVG `feGaussianBlur` glow). Dark-only theme tokens in `src/app/globals.css`.
