/**
 * Internal-transfer matching. Pairs an outflow in one account with an equal
 * inflow in another within a few days (e.g. ANZ → Revolut top-up, ANZ →
 * Savings). Flagged transfers are excluded from spending/income totals so
 * net-worth and category figures don't double-count. Pure & DB-agnostic.
 */

import { daysBetween } from "./stats";

export interface TransferTxn {
  id: number;
  accountId: number;
  amount: number; // signed cents
  date: string;
}

export function matchTransfers(
  txns: TransferTxn[],
  dayWindow = 3,
): Set<number> {
  const flagged = new Set<number>();
  const byMag = new Map<number, TransferTxn[]>();
  for (const t of txns) {
    const mag = Math.abs(t.amount);
    if (!byMag.has(mag)) byMag.set(mag, []);
    byMag.get(mag)!.push(t);
  }
  for (const list of byMag.values()) {
    const pos = list.filter((t) => t.amount > 0);
    const neg = list.filter((t) => t.amount < 0);
    const usedNeg = new Set<number>();
    for (const p of pos) {
      const match = neg.find(
        (n) =>
          !usedNeg.has(n.id) &&
          n.accountId !== p.accountId &&
          Math.abs(daysBetween(n.date, p.date)) <= dayWindow,
      );
      if (match) {
        flagged.add(p.id);
        flagged.add(match.id);
        usedNeg.add(match.id);
      }
    }
  }
  return flagged;
}
