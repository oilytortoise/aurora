/**
 * Reconstructs month-end balance history per account + a net-worth total,
 * working backwards from each account's known current balance through its
 * transaction history. Pure & DB-agnostic — used by the import pipeline and
 * the seed. Credit accounts carry a negative current balance (a liability).
 */

export interface SnapAccount {
  id: number;
  currentBalance: number; // cents (negative for credit/liabilities)
}

export interface SnapTxn {
  accountId: number;
  date: string; // YYYY-MM-DD
  amount: number; // signed cents
}

export interface SnapshotRow {
  snapshotDate: string; // YYYY-MM-DD (month end)
  accountId: number | null; // null = net-worth total
  balance: number;
  isNetWorthTotal: boolean;
}

function monthEnd(year: number, month0: number): string {
  const d = new Date(year, month0 + 1, 0); // last day of month
  return d.toISOString().slice(0, 10);
}

export function buildBalanceSnapshots(
  accounts: SnapAccount[],
  txns: SnapTxn[],
): SnapshotRow[] {
  if (!txns.length) return [];

  // Per-account running balance after each txn (forward from derived opening).
  const byAccount = new Map<number, SnapTxn[]>();
  for (const t of txns) {
    if (!byAccount.has(t.accountId)) byAccount.set(t.accountId, []);
    byAccount.get(t.accountId)!.push(t);
  }

  // accountId -> sorted [{date, balanceAfter}]
  const ledgers = new Map<number, { date: string; balance: number }[]>();
  const openings = new Map<number, number>();
  for (const acc of accounts) {
    const list = (byAccount.get(acc.id) ?? []).slice().sort((a, b) =>
      a.date.localeCompare(b.date),
    );
    const totalDelta = list.reduce((s, t) => s + t.amount, 0);
    const opening = acc.currentBalance - totalDelta;
    openings.set(acc.id, opening);
    let bal = opening;
    const ledger: { date: string; balance: number }[] = [];
    for (const t of list) {
      bal += t.amount;
      ledger.push({ date: t.date, balance: bal });
    }
    ledgers.set(acc.id, ledger);
  }

  // Month boundaries across all txns.
  const dates = txns.map((t) => t.date).sort();
  const first = dates[0];
  const last = dates[dates.length - 1];
  const [fy, fm] = first.split("-").map(Number);
  const [ly, lm] = last.split("-").map(Number);

  const rows: SnapshotRow[] = [];
  let y = fy;
  let m = fm - 1; // 0-based
  while (y < ly || (y === ly && m <= lm - 1)) {
    const me = monthEnd(y, m);
    let total = 0;
    for (const acc of accounts) {
      const ledger = ledgers.get(acc.id) ?? [];
      // Default to the account's opening balance (covers months before the
      // first txn and accounts with no txns at all).
      let bal = openings.get(acc.id) ?? acc.currentBalance;
      for (const entry of ledger) {
        if (entry.date <= me) bal = entry.balance;
        else break;
      }
      rows.push({
        snapshotDate: me,
        accountId: acc.id,
        balance: Math.round(bal),
        isNetWorthTotal: false,
      });
      total += bal;
    }
    rows.push({
      snapshotDate: me,
      accountId: null,
      balance: Math.round(total),
      isNetWorthTotal: true,
    });
    m++;
    if (m > 11) {
      m = 0;
      y++;
    }
  }
  return rows;
}
