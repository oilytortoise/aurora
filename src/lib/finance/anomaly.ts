/**
 * Anomaly detection. Flags single transactions that are unusually large for
 * their category or merchant (rolling mean + σ). Pure & DB-agnostic.
 */

import { mean, std } from "./stats";

export interface AnomalyTxn {
  id: number;
  categoryId: number | null;
  merchant: string | null;
  amount: number; // signed cents
  date: string;
}

interface Group {
  ids: number[];
  mags: number[];
}

function groupBy(
  txns: AnomalyTxn[],
  key: (t: AnomalyTxn) => string | number | null,
): Group[] {
  const map = new Map<string | number, Group>();
  for (const t of txns) {
    const k = key(t);
    if (k === null) continue;
    if (!map.has(k)) map.set(k, { ids: [], mags: [] });
    const g = map.get(k)!;
    g.ids.push(t.id);
    g.mags.push(Math.abs(t.amount));
  }
  return [...map.values()];
}

function flagOutliers(
  groups: Group[],
  minN: number,
  zThreshold: number,
  minAbove: number,
  out: Set<number>,
) {
  for (const g of groups) {
    if (g.mags.length < minN) continue;
    const m = mean(g.mags);
    const s = std(g.mags);
    if (s === 0) continue;
    const threshold = m + zThreshold * s;
    for (let i = 0; i < g.mags.length; i++) {
      if (g.mags[i] > threshold && g.mags[i] - m > minAbove) {
        out.add(g.ids[i]);
      }
    }
  }
}

/** Returns the set of transaction ids considered anomalous. */
export function detectAnomalies(txns: AnomalyTxn[]): Set<number> {
  const expenses = txns.filter((t) => t.amount < 0);
  const flagged = new Set<number>();
  // Large-for-category (≥6 samples, >2.5σ and >$150 above the norm)
  flagOutliers(groupBy(expenses, (t) => t.categoryId), 6, 2.5, 15_000, flagged);
  // Large-for-merchant (≥4 samples, >2.5σ and >$100 above the norm)
  flagOutliers(groupBy(expenses, (t) => t.merchant), 4, 2.5, 10_000, flagged);
  return flagged;
}
