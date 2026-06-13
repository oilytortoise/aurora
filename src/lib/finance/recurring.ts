/**
 * Recurring-subscription detection. Groups expense transactions by merchant,
 * clusters by amount, then classifies cadence from the median inter-arrival
 * gap. Pure & DB-agnostic. Caller persists results + flags member txns.
 */

import { Cadence } from "../db/schema";
import { addDays, clamp, daysBetween, mean, median, std } from "./stats";

export interface RecurringTxn {
  id: number;
  merchant: string | null;
  amount: number; // signed cents
  date: string; // YYYY-MM-DD
  accountId: number;
  categoryId: number | null;
}

export interface DetectedSubscription {
  merchant: string;
  amount: number; // positive magnitude (median)
  amountVariance: number;
  cadence: Cadence;
  nextExpected: string;
  lastSeen: string;
  accountId: number;
  categoryId: number | null;
  confidence: number;
  sampleTxnIds: number[];
}

function cadenceFromGap(g: number): Cadence | null {
  if (g >= 5 && g <= 9) return "weekly";
  if (g >= 12 && g <= 16) return "fortnightly";
  if (g >= 25 && g <= 34) return "monthly";
  if (g >= 84 && g <= 98) return "quarterly";
  if (g >= 330 && g <= 400) return "annual";
  return null;
}

function mode<T>(xs: T[]): T | null {
  const counts = new Map<T, number>();
  let best: T | null = null;
  let bestN = 0;
  for (const x of xs) {
    const n = (counts.get(x) ?? 0) + 1;
    counts.set(x, n);
    if (n > bestN) {
      bestN = n;
      best = x;
    }
  }
  return best;
}

export function detectRecurring(
  txns: RecurringTxn[],
): DetectedSubscription[] {
  const expenses = txns.filter((t) => t.amount < 0 && t.merchant);
  const byMerchant = new Map<string, RecurringTxn[]>();
  for (const t of expenses) {
    const key = t.merchant!.toLowerCase();
    if (!byMerchant.has(key)) byMerchant.set(key, []);
    byMerchant.get(key)!.push(t);
  }

  const out: DetectedSubscription[] = [];

  for (const group of byMerchant.values()) {
    if (group.length < 3) continue;

    // Cluster around the median magnitude (tolerate small price changes).
    const mags = group.map((t) => Math.abs(t.amount));
    const m = median(mags);
    const tol = Math.max(m * 0.12, 300); // ±12% or ±$3
    const cluster = group.filter((t) => Math.abs(Math.abs(t.amount) - m) <= tol);
    if (cluster.length < 3) continue;

    cluster.sort((a, b) => a.date.localeCompare(b.date));
    const gaps: number[] = [];
    for (let i = 1; i < cluster.length; i++) {
      gaps.push(daysBetween(cluster[i - 1].date, cluster[i].date));
    }
    if (gaps.length < 2) continue;

    const medGap = median(gaps);
    const cadence = cadenceFromGap(medGap);
    if (!cadence) continue;

    const meanGap = mean(gaps);
    const cov = meanGap > 0 ? std(gaps) / meanGap : 1;
    if (cov > 0.35) continue; // too irregular

    const clusterMags = cluster.map((t) => Math.abs(t.amount));
    const amount = Math.round(median(clusterMags));
    const variance = Math.round(Math.max(...clusterMags) - Math.min(...clusterMags));
    const lastSeen = cluster[cluster.length - 1].date;
    const confidence = clamp(
      (cluster.length / 6) * (1 - Math.min(cov, 0.6)),
      0.3,
      0.99,
    );

    out.push({
      merchant: cluster[0].merchant!,
      amount,
      amountVariance: variance,
      cadence,
      nextExpected: addDays(lastSeen, medGap),
      lastSeen,
      accountId: mode(cluster.map((t) => t.accountId)) ?? cluster[0].accountId,
      categoryId: mode(cluster.map((t) => t.categoryId)) ?? null,
      confidence: Math.round(confidence * 100) / 100,
      sampleTxnIds: cluster.map((t) => t.id),
    });
  }

  // Most expensive / most frequent first.
  return out.sort((a, b) => b.amount - a.amount);
}
