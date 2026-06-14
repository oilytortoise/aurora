# Aurora — Personal Finance Command Deck

A holographic, dark-mode personal finance app for **tracking, monitoring, and forecasting** your money. Built for NZ banking (ANZ, Revolut, Dosh), private and on-device.

> "Spaceship holographic display" aesthetic — layered glass, neon glow, aurora gradients, and graphs over tables.

## What it does

- **Command Deck** — net-worth forecast with a confidence band, KPI cards (net worth, monthly net, burn rate, runway), anomaly signals, 50/30/20 split, upcoming charges.
- **Spending** — category donut, 12-month stacked-area trends, a daily-spend calendar heatmap, top merchants.
- **Cash Flow** — best/realistic/worst scenario projection, a runway gauge, and an income→buckets→categories Sankey.
- **Accounts** — net-worth line, per-account cards with sparklines, balance composition.
- **Investments** — portfolio value vs cost over time, allocation donut, per-holding gain/loss, top performer / biggest drag. Reads from your **stock-tracker** app and rolls into net worth.
- **Budgets & Goals** — radial budget gauges (amber→pink as you approach the limit), 50/30/20 tracker, savings-goal rings with projected completion dates.
- **Subscriptions** — auto-detected recurring charges, cadence breakdown, confidence, cancel tracking.
- **Transactions** — searchable/filterable ledger with inline re-categorization that **learns** (creating merchant rules for future imports).

### Intelligence (all on-device)
- **Auto-categorization** — a rules engine (NZ-merchant aware) that learns from your corrections.
- **Recurring detection** — clusters by merchant + amount, classifies cadence from inter-arrival gaps.
- **Anomaly detection** — flags transactions that are unusually large for their category/merchant.
- **Forecasting** — rolling 12-month cash-flow projection, runway, savings-goal ETA, 3-scenario planning.
- **Transfer matching** — pairs internal account-to-account moves so spending/net-worth aren't double-counted. Anything you put in the **Transfers** category is excluded from income/expense totals too, even if it wasn't auto-paired.

## Getting your data in

| Source | How | Status |
|---|---|---|
| **ANZ NZ** | Export CSV from internet banking → drag into **Import** | ✅ |
| **Revolut** | Export CSV (Statements) → drag into **Import** | ✅ |
| **Dosh** | Export CSV from the wallet → drag into **Import** (NZD; auto-detects signed-amount or money-in/out layouts) | ✅ |
| **Akahu (live)** | NZ open-banking OAuth (auto-sync ANZ) | 🔜 designed seam, not yet enabled |
| **Sharesies / investments** | Read from the sibling **stock-tracker** SQLite DB (read-only) | ✅ |

ANZ NZ has no personal API, so CSV is the path today. The `SourceAdapter` seam (`src/lib/sources/`) means an Akahu live adapter drops in later with **zero schema or pipeline changes**.

**Investments:** Sharesies has no public API either, so Aurora reads your portfolio from the sibling `stock-tracker` app's database (`src/lib/investments/source.ts`, read-only). It auto-detects `../stock-tracker/data/db.sqlite`; override with `STOCK_TRACKER_DB`. Run `npm run snapshot` in stock-tracker to keep it fresh. The portfolio value rolls into Aurora's net worth.

stock-tracker now converts your holdings (USD, AUD, …) into a single **reporting currency** at snapshot time. When that's **NZD** (its default), the portfolio rolls straight into your NZD net worth. If you set stock-tracker's reporting currency to something else, Aurora shows the portfolio on the Investments page in that currency and leaves it out of net worth (it doesn't do its own FX). After upgrading stock-tracker, **re-run a snapshot there** so older pre-conversion rows get restated in NZD.

## Quick start

> **Requirements:** Node 20+ and a C toolchain (`better-sqlite3` builds a native module on install — on macOS that means Xcode Command Line Tools). The `data/` database is **not** committed, so a fresh clone recreates it with the steps below.

```bash
npm install
npx drizzle-kit push     # create the local SQLite schema (data/db.sqlite)
npm run seed             # ~2 years of realistic NZ demo data
npm run dev              # http://localhost:3000
```

**Setting it up with your own data instead of the demo?** Skip `npm run seed` (it
wipes the DB to build demo data) and seed just the category set + rules:

```bash
npm install
npx drizzle-kit push       # create the local SQLite schema
npm run seed:categories    # categories + auto-categorization rules (no demo data)
npm run dev                # then import your CSVs via the Import button
```

`npm run seed:categories` is also the fix if your **categories list is empty** — it's
idempotent and will categorize transactions you've already imported.

To add a Dosh (or other) account: **Accounts → Add account**, set the **Statement format** so imports pre-select the right CSV parser.

Aurora runs **unlocked** until you set a password:

```bash
npm run set-password     # writes AUTH_SECRET to .env.local; restart to lock
```

## Install it as an app (PWA)

Aurora is a Progressive Web App — add it to a phone or desktop home screen and it
launches **standalone** (no browser chrome), with its own icon, theme-coloured
status bar, and an offline screen.

- **Desktop (Chrome/Edge):** open the app → the install icon in the address bar → **Install**.
- **iPhone / iPad (Safari):** Share → **Add to Home Screen** (Aurora shows a one-time hint).
- **Android (Chrome):** menu → **Install app**.

Two things have to be true for the browser to offer install:

1. **A production build.** The service worker only registers in production
   (`npm run build` then `npm start`) so it never fights dev HMR or caches stale chunks.
2. **A secure context.** `localhost` qualifies, but a phone reaching Aurora over your
   LAN needs **HTTPS**. Easiest paths: a TLS reverse proxy (Caddy/Nginx), `tailscale serve`
   (gives you HTTPS for free), or a tunnel (`cloudflared` / `ngrok`). For a quick LAN
   test you can also run `npm run dev -- --experimental-https`.

The service worker caches the app shell and static assets, but **never `/api/*`** — every
data request hits the network, so an installed Aurora can't show a stale balance. If it
can't reach the server it shows the offline screen instead.

The icon set is generated from one vector source — regenerate it with `npm run icons`
(writes `public/icons/*` and `src/app/icon.svg`).

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 + shadcn/ui · TanStack Query · Drizzle ORM + better-sqlite3 · Recharts (+ custom SVG glow) · d3-sankey · Motion. Money is stored as **integer cents**; all formatting goes through `formatCurrency`.

## Scripts

- `npm run dev` / `build` / `start`
- `npm run db:push` — push schema changes to SQLite
- `npm run seed` — regenerate demo data (⚠️ wipes the DB and rebuilds ~2yr of demo data)
- `npm run seed:categories` — seed **only** the categories + auto-categorization rules (safe on a real DB; also categorizes already-imported transactions). Use this on a fresh install where you'll import your own data.
- `npm run snapshot` — recompute net-worth snapshots + derived state
- `npm run set-password` — set/lock the app password
- `npm run icons` — regenerate the PWA icon set from the vector source

Your data lives in `data/db.sqlite` (gitignored). Nothing leaves the device.
