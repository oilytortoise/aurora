/**
 * The source-adapter seam. Every data source — ANZ CSV, Revolut CSV, and a
 * future Akahu live feed — implements `SourceAdapter` and emits the same
 * `NormalizedTransaction[]`. Nothing downstream (dedupe, categorize, detect,
 * persist) ever branches on where the data came from.
 */

import { createHash } from "node:crypto";
import type { Source } from "../db/schema";

export interface NormalizedTransaction {
  date: string; // YYYY-MM-DD
  postedDate?: string | null;
  amount: number; // signed cents (− = expense)
  currency: string;
  baseAmount?: number | null; // NZD cents
  fxRate?: number | null;
  description: string; // cleaned
  rawDescription: string; // untouched source string
  merchant?: string | null;
  balanceAfter?: number | null;
  tranType?: string | null;
  bankReference?: string | null;
}

export type AdapterInput =
  | { kind: "file"; csvText: string }
  | { kind: "live"; accessToken: string };

export interface SourceAdapter {
  source: Source;
  kind: "file" | "live";
  label: string;
  /** ANZ/Revolut parse a CSV; a future Akahu adapter fetches from its API. */
  fetchTransactions(input: AdapterInput): Promise<NormalizedTransaction[]>;
}

/** Stable dedupe key. Re-importing overlapping CSV windows is idempotent. */
export function txnHash(accountId: number, n: NormalizedTransaction): string {
  const norm = n.description.toLowerCase().replace(/\s+/g, " ").trim();
  return createHash("sha256")
    .update(`${accountId}:${n.date}:${n.amount}:${norm}`)
    .digest("hex");
}
