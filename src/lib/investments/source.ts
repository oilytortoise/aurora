/**
 * Investment integration: reads the sibling `stock-tracker` SQLite DB
 * (read-only) to surface the Sharesies/stock portfolio inside Aurora —
 * holdings, value-over-time, and gain/loss — without re-entering any data.
 *
 * Sharesies has no public API, so the user's existing stock-tracker (which
 * already pulls quotes via yahoo-finance2 and keeps daily snapshots) is the
 * source of truth. Values are stored in dollars there; we convert to cents.
 *
 * Path: env STOCK_TRACKER_DB, else the sibling ../stock-tracker/data/db.sqlite.
 * Resilient: if the DB/tables are missing, returns { available: false }.
 */

import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import type { InvestmentsDTO, HoldingDTO } from "../finance/dto";

function dbPath(): string {
  if (process.env.STOCK_TRACKER_DB) return process.env.STOCK_TRACKER_DB;
  return path.resolve(process.cwd(), "..", "stock-tracker", "data", "db.sqlite");
}

let _conn: Database.Database | null = null;
let _connPath: string | null = null;

function conn(): Database.Database | null {
  const p = dbPath();
  if (_conn && _connPath === p) return _conn;
  if (_conn) {
    try {
      _conn.close();
    } catch {
      /* ignore */
    }
    _conn = null;
  }
  if (!fs.existsSync(p)) return null;
  try {
    const db = new Database(p, { readonly: true, fileMustExist: true });
    db.pragma("busy_timeout = 2000");
    _conn = db;
    _connPath = p;
    return db;
  } catch {
    return null;
  }
}

const c = (dollars: number) => Math.round(dollars * 100);

const EMPTY: InvestmentsDTO = {
  available: false,
  asOf: null,
  source: dbPath(),
  totalValue: 0,
  totalCost: 0,
  totalGain: 0,
  totalGainPct: 0,
  dayChange: 0,
  dayChangePct: 0,
  holdingCount: 0,
  holdings: [],
  history: [],
  bestMover: null,
  worstMover: null,
};

interface SnapRow {
  snapshot_date: string;
  total_value: number;
  total_cost: number;
}
interface HoldingRow {
  ticker: string;
  value: number;
  cost: number;
}

export function loadInvestments(): InvestmentsDTO {
  const db = conn();
  if (!db) return { ...EMPTY };
  try {
    const latest = db
      .prepare(
        "select snapshot_date, total_value, total_cost from portfolio_snapshots order by snapshot_date desc limit 1",
      )
      .get() as SnapRow | undefined;
    if (!latest) return { ...EMPTY };

    const prev = db
      .prepare(
        "select total_value from portfolio_snapshots where snapshot_date < ? order by snapshot_date desc limit 1",
      )
      .get(latest.snapshot_date) as { total_value: number } | undefined;

    const holdingDate = (
      db.prepare("select max(snapshot_date) d from holding_snapshots").get() as
        | { d: string | null }
        | undefined
    )?.d;
    const holdingRows = holdingDate
      ? (db
          .prepare(
            "select ticker, value, cost from holding_snapshots where snapshot_date = ? order by value desc",
          )
          .all(holdingDate) as HoldingRow[])
      : [];

    const historyRows = db
      .prepare(
        "select snapshot_date, total_value, total_cost from portfolio_snapshots order by snapshot_date",
      )
      .all() as SnapRow[];

    const totalValue = c(latest.total_value);
    const totalCost = c(latest.total_cost);
    const totalGain = totalValue - totalCost;
    const dayChange = prev ? totalValue - c(prev.total_value) : 0;

    const holdings: HoldingDTO[] = holdingRows.map((h) => {
      const value = c(h.value);
      const cost = c(h.cost);
      return {
        ticker: h.ticker,
        value,
        cost,
        gain: value - cost,
        gainPct: cost ? ((value - cost) / cost) * 100 : 0,
        weight: totalValue ? (value / totalValue) * 100 : 0,
      };
    });

    const movers = [...holdings].filter((h) => h.cost > 0).sort((a, b) => b.gainPct - a.gainPct);

    return {
      available: true,
      asOf: latest.snapshot_date,
      source: dbPath(),
      totalValue,
      totalCost,
      totalGain,
      totalGainPct: totalCost ? (totalGain / totalCost) * 100 : 0,
      dayChange,
      dayChangePct: prev && prev.total_value ? (dayChange / c(prev.total_value)) * 100 : 0,
      holdingCount: holdings.length,
      holdings,
      history: historyRows.map((r) => ({
        date: r.snapshot_date,
        value: c(r.total_value),
        cost: c(r.total_cost),
      })),
      bestMover: movers[0] ?? null,
      worstMover: movers.length ? movers[movers.length - 1] : null,
    };
  } catch {
    return { ...EMPTY };
  }
}

/** Portfolio value (cents) at or before a date, carried forward. 0 if none. */
export function investmentValueAt(
  history: { date: string; value: number }[],
  dateISO: string,
): number {
  let v = 0;
  for (const h of history) {
    if (h.date <= dateISO) v = h.value;
    else break;
  }
  return v;
}
