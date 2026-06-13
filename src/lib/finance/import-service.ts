/**
 * DB orchestration for imports + the "recompute derived state" pass. Used by
 * the API import/commit route. The transform stages (parse/normalize/dedupe/
 * categorize/detect) are the pure functions from this folder + sources/.
 */

import { desc, eq, inArray } from "drizzle-orm";
import { db } from "../db";
import {
  accounts,
  balanceSnapshots,
  categoryRules,
  importBatches,
  recurringSubscriptions,
  transactions,
  type Source,
} from "../db/schema";
import { categorize, sortRules, type RuleLike } from "./categorize";
import { detectAnomalies } from "./anomaly";
import { detectRecurring } from "./recurring";
import { matchTransfers } from "./transfers";
import { buildBalanceSnapshots } from "./snapshots";
import { txnHash, type NormalizedTransaction } from "../sources/types";

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export async function loadSortedRules(): Promise<RuleLike[]> {
  const rules = await db.select().from(categoryRules);
  return sortRules(
    rules.map((r) => ({
      matchType: r.matchType,
      pattern: r.pattern,
      categoryId: r.categoryId,
      priority: r.priority,
      hitCount: r.hitCount,
    })),
  );
}

export interface ImportReport {
  batchId: number;
  total: number;
  imported: number;
  duplicate: number;
  skipped: number;
  dateRangeStart: string | null;
  dateRangeEnd: string | null;
}

export async function commitImport(
  accountId: number,
  source: Source,
  normalized: NormalizedTransaction[],
  fileName: string | null,
): Promise<ImportReport> {
  const dates = normalized.map((n) => n.date).sort();
  const dateRangeStart = dates[0] ?? null;
  const dateRangeEnd = dates[dates.length - 1] ?? null;

  const [batch] = await db
    .insert(importBatches)
    .values({
      source,
      accountId,
      fileName,
      rowsTotal: normalized.length,
      dateRangeStart,
      dateRangeEnd,
      status: "pending",
    })
    .returning({ id: importBatches.id });
  const batchId = batch.id;

  const rules = await loadSortedRules();

  // hash + categorize
  const candidates = normalized.map((n) => {
    const hash = txnHash(accountId, n);
    const categoryId = categorize(
      { description: n.description, merchant: n.merchant, amount: n.amount },
      rules,
    );
    return { n, hash, categoryId };
  });

  // dedupe against existing hashes
  const hashes = candidates.map((c) => c.hash);
  const existing = new Set<string>();
  for (const part of chunk(hashes, 400)) {
    const rows = await db
      .select({ hash: transactions.hash })
      .from(transactions)
      .where(inArray(transactions.hash, part));
    rows.forEach((r) => existing.add(r.hash));
  }
  // de-dupe within this file too
  const seen = new Set<string>();
  const fresh = candidates.filter((c) => {
    if (existing.has(c.hash) || seen.has(c.hash)) return false;
    seen.add(c.hash);
    return true;
  });

  if (fresh.length) {
    const values = fresh.map((c) => ({
      accountId,
      hash: c.hash,
      date: c.n.date,
      postedDate: c.n.postedDate ?? null,
      amount: c.n.amount,
      currency: c.n.currency,
      baseAmount: c.n.baseAmount ?? null,
      fxRate: c.n.fxRate ?? null,
      description: c.n.description,
      rawDescription: c.n.rawDescription,
      merchant: c.n.merchant ?? null,
      categoryId: c.categoryId,
      categorySource: (c.categoryId ? "rule" : "uncategorized") as
        | "rule"
        | "uncategorized",
      balanceAfter: c.n.balanceAfter ?? null,
      tranType: c.n.tranType ?? null,
      bankReference: c.n.bankReference ?? null,
      importBatchId: batchId,
    }));
    for (const part of chunk(values, 200)) {
      await db.insert(transactions).values(part).onConflictDoNothing();
    }
  }

  const imported = fresh.length;
  const duplicate = normalized.length - imported;
  await db
    .update(importBatches)
    .set({ rowsImported: imported, rowsDuplicate: duplicate, status: "completed" })
    .where(eq(importBatches.id, batchId));

  await recomputeDerived();

  return {
    batchId,
    total: normalized.length,
    imported,
    duplicate,
    skipped: 0,
    dateRangeStart,
    dateRangeEnd,
  };
}

/**
 * Recompute everything that's derived from the raw transaction ledger:
 * transfer flags, recurring subscriptions, anomalies, account balances, and
 * net-worth snapshots. Idempotent. Called after import / revert / re-categorize.
 */
export async function recomputeDerived(): Promise<void> {
  const txns = await db
    .select({
      id: transactions.id,
      accountId: transactions.accountId,
      amount: transactions.amount,
      date: transactions.date,
      merchant: transactions.merchant,
      categoryId: transactions.categoryId,
      balanceAfter: transactions.balanceAfter,
    })
    .from(transactions);
  if (!txns.length) return;

  // --- transfers ---
  const transferIds = matchTransfers(
    txns.map((t) => ({
      id: t.id,
      accountId: t.accountId,
      amount: t.amount,
      date: t.date,
    })),
  );
  await db.update(transactions).set({ isTransfer: false });
  for (const part of chunk([...transferIds], 400)) {
    await db
      .update(transactions)
      .set({ isTransfer: true })
      .where(inArray(transactions.id, part));
  }

  // --- anomalies ---
  const anomalyIds = detectAnomalies(
    txns
      .filter((t) => !transferIds.has(t.id))
      .map((t) => ({
        id: t.id,
        categoryId: t.categoryId,
        merchant: t.merchant,
        amount: t.amount,
        date: t.date,
      })),
  );
  await db.update(transactions).set({ isAnomaly: false });
  for (const part of chunk([...anomalyIds], 400)) {
    await db
      .update(transactions)
      .set({ isAnomaly: true })
      .where(inArray(transactions.id, part));
  }

  // --- recurring subscriptions ---
  const detected = detectRecurring(
    txns
      .filter((t) => !transferIds.has(t.id))
      .map((t) => ({
        id: t.id,
        merchant: t.merchant,
        amount: t.amount,
        date: t.date,
        accountId: t.accountId,
        categoryId: t.categoryId,
      })),
  );
  const prior = await db.select().from(recurringSubscriptions);
  const priorStatus = new Map(
    prior.map((p) => [p.merchant.toLowerCase(), p.status]),
  );
  await db.delete(recurringSubscriptions);
  await db.update(transactions).set({ isRecurring: false });
  const recurringTxnIds = new Set<number>();
  for (const sub of detected) {
    await db.insert(recurringSubscriptions).values({
      merchant: sub.merchant,
      categoryId: sub.categoryId,
      amount: sub.amount,
      amountVariance: sub.amountVariance,
      cadence: sub.cadence,
      nextExpected: sub.nextExpected,
      lastSeen: sub.lastSeen,
      accountId: sub.accountId,
      status: priorStatus.get(sub.merchant.toLowerCase()) ?? "candidate",
      confidence: sub.confidence,
      sampleTxnIds: sub.sampleTxnIds,
    });
    sub.sampleTxnIds.forEach((id) => recurringTxnIds.add(id));
  }
  for (const part of chunk([...recurringTxnIds], 400)) {
    await db
      .update(transactions)
      .set({ isRecurring: true })
      .where(inArray(transactions.id, part));
  }

  // --- account current balances (latest running balance when available) ---
  const accs = await db.select().from(accounts);
  for (const acc of accs) {
    const latest = await db
      .select({ balanceAfter: transactions.balanceAfter })
      .from(transactions)
      .where(eq(transactions.accountId, acc.id))
      .orderBy(desc(transactions.date), desc(transactions.id))
      .limit(1);
    if (latest.length && latest[0].balanceAfter != null) {
      await db
        .update(accounts)
        .set({ currentBalance: latest[0].balanceAfter })
        .where(eq(accounts.id, acc.id));
    }
  }

  // --- net-worth snapshots ---
  const accsNow = await db.select().from(accounts);
  const snaps = buildBalanceSnapshots(
    accsNow.map((a) => ({ id: a.id, currentBalance: a.currentBalance })),
    txns.map((t) => ({ accountId: t.accountId, date: t.date, amount: t.amount })),
  );
  await db.delete(balanceSnapshots);
  for (const part of chunk(snaps, 200)) {
    await db.insert(balanceSnapshots).values(part);
  }
}
