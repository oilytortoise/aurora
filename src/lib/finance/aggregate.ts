/**
 * Server-side aggregation. Loads the ledger and shapes it into the DTOs the
 * UI consumes. Runs in API route handlers (Node). For a single-user local
 * SQLite DB (~2k rows) we load and aggregate in JS for flexibility.
 */

import { and, asc, desc, eq, gte, inArray, like, lte, or, sql } from "drizzle-orm";
import { db } from "../db";
import {
  accounts as accountsT,
  balanceSnapshots,
  budgets as budgetsT,
  categories as categoriesT,
  goals as goalsT,
  recurringSubscriptions,
  transactions as txnsT,
  type Account,
  type Category,
  type Transaction,
} from "../db/schema";
import { buildForecast, projectGoalCompletion, type MonthlyPoint } from "./forecast";
import { investmentValueAt, loadInvestments } from "../investments/source";
import type { InvestmentsDTO } from "./dto";
import type {
  AccountDTO,
  AnomalyDTO,
  BudgetsDTO,
  BucketDTO,
  CashflowDTO,
  CategoryDTO,
  CategorySpendDTO,
  DashboardDTO,
  ForecastPointDTO,
  GoalDTO,
  MonthlyPointDTO,
  NetWorthDTO,
  SankeyDTO,
  SpendingDTO,
  SubscriptionsDTO,
  TransactionDTO,
  TransactionPageDTO,
} from "./dto";

const LIQUID_TYPES = new Set(["checking", "savings", "cash"]);
// Transactions in this category are moves between the user's own accounts, so
// they're treated as transfers (excluded from income/expense/spending) even
// when the auto-matcher didn't pair them.
const TRANSFERS_SLUG = "transfers";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
function daysAgoISO(n: number) {
  return new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
}
function currentMonth() {
  return todayISO().slice(0, 7);
}

async function loadCore() {
  const [accs, cats, txns] = await Promise.all([
    db.select().from(accountsT).orderBy(asc(accountsT.displayOrder)),
    db.select().from(categoriesT),
    db.select().from(txnsT),
  ]);
  const catById = new Map<number, Category>(cats.map((c) => [c.id, c]));
  const accById = new Map<number, Account>(accs.map((a) => [a.id, a]));
  // Fold the "Transfers" category into the isTransfer flag (in-memory only) so
  // every downstream aggregation that already skips transfers excludes these
  // own-account moves too — no per-call-site change needed.
  const transferCatId = cats.find((c) => c.slug === TRANSFERS_SLUG)?.id ?? null;
  if (transferCatId != null) {
    for (const t of txns) {
      if (t.categoryId === transferCatId) t.isTransfer = true;
    }
  }
  return { accs, cats, txns, catById, accById, transferCatId };
}

function netWorth(accs: Account[]): number {
  return accs.reduce((s, a) => s + a.currentBalance, 0);
}
function liquidBalance(accs: Account[]): number {
  return accs
    .filter((a) => LIQUID_TYPES.has(a.type))
    .reduce((s, a) => s + a.currentBalance, 0);
}

function monthlyCashflow(txns: Transaction[]): MonthlyPointDTO[] {
  const map = new Map<string, { income: number; expense: number }>();
  for (const t of txns) {
    if (t.isTransfer) continue;
    const mk = t.date.slice(0, 7);
    if (!map.has(mk)) map.set(mk, { income: 0, expense: 0 });
    const e = map.get(mk)!;
    if (t.amount > 0) e.income += t.amount;
    else e.expense += -t.amount;
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, v]) => ({ month, income: v.income, expense: v.expense, net: v.income - v.expense }));
}

function completeHistory(txns: Transaction[]): MonthlyPoint[] {
  const cm = currentMonth();
  return monthlyCashflow(txns).filter((m) => m.month < cm);
}

function bucketBreakdown(
  txns: Transaction[],
  catById: Map<number, Category>,
  inRange: (date: string) => boolean,
): BucketDTO {
  let needs = 0,
    wants = 0,
    income = 0,
    savingsSpend = 0;
  for (const t of txns) {
    if (t.isTransfer || !inRange(t.date)) continue;
    if (t.amount > 0) {
      income += t.amount;
      continue;
    }
    const b = t.categoryId ? catById.get(t.categoryId)?.budgetBucket : null;
    const mag = -t.amount;
    if (b === "needs") needs += mag;
    else if (b === "savings") savingsSpend += mag;
    else wants += mag; // wants + uncategorized default to discretionary
  }
  const implied = Math.max(0, income - needs - wants - savingsSpend);
  return { needs, wants, savings: savingsSpend + implied, income };
}

function spendByCategory(
  txns: Transaction[],
  catById: Map<number, Category>,
): CategorySpendDTO[] {
  const map = new Map<number, { amount: number; count: number }>();
  let total = 0;
  for (const t of txns) {
    if (t.isTransfer || t.amount >= 0) continue;
    const id = t.categoryId ?? -1;
    if (!map.has(id)) map.set(id, { amount: 0, count: 0 });
    const e = map.get(id)!;
    e.amount += -t.amount;
    e.count += 1;
    total += -t.amount;
  }
  const out: CategorySpendDTO[] = [];
  for (const [id, v] of map) {
    const c = catById.get(id);
    out.push({
      id,
      slug: c?.slug ?? "uncategorized",
      name: c?.name ?? "Uncategorized",
      color: c?.color ?? "#6b7280",
      icon: c?.icon ?? null,
      amount: v.amount,
      pct: total ? (v.amount / total) * 100 : 0,
      count: v.count,
      bucket: c?.budgetBucket ?? null,
    });
  }
  return out.sort((a, b) => b.amount - a.amount);
}

function cadenceMonthly(cadence: string, amount: number): number {
  switch (cadence) {
    case "weekly":
      return amount * 4.3333;
    case "fortnightly":
      return amount * 2.1667;
    case "monthly":
      return amount;
    case "quarterly":
      return amount / 3;
    case "annual":
      return amount / 12;
    default:
      return amount;
  }
}

// ----------------------------------------------------------------- DASHBOARD
export async function getDashboard(): Promise<DashboardDTO> {
  const { accs, txns, catById } = await loadCore();
  const nw = netWorth(accs);
  const liquid = liquidBalance(accs);
  const cm = currentMonth();

  const history = completeHistory(txns);
  const inv = loadInvestments();
  // Only fold the portfolio into NZD net worth when it's reported in NZD;
  // a foreign-currency snapshot is shown on /investments but not summed here.
  const invInNw = inv.available && inv.inBaseCurrency;
  const investValue = invInNw ? inv.totalValue : 0;
  const nwTotal = nw + investValue; // net worth incl. investment portfolio
  const forecast = buildForecast(nwTotal, history, 12);

  // category mean magnitude (for anomaly deviation)
  const catMag = new Map<number, { sum: number; n: number }>();
  for (const t of txns) {
    if (t.amount >= 0 || t.isTransfer) continue;
    const id = t.categoryId ?? -1;
    if (!catMag.has(id)) catMag.set(id, { sum: 0, n: 0 });
    const e = catMag.get(id)!;
    e.sum += -t.amount;
    e.n += 1;
  }

  // current-month cashflow
  const monthTxns = txns.filter((t) => t.date.startsWith(cm) && !t.isTransfer);
  const monthIncome = monthTxns.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const monthExpense = monthTxns.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0);

  // net-worth snapshots
  const snaps = await db
    .select()
    .from(balanceSnapshots)
    .where(eq(balanceSnapshots.isNetWorthTotal, true))
    .orderBy(asc(balanceSnapshots.snapshotDate));
  const netWorthSeries = snaps.map((s) => ({
    date: s.snapshotDate,
    balance: s.balance + (invInNw ? investmentValueAt(inv.history, s.snapshotDate) : 0),
  }));
  const prior =
    netWorthSeries.length >= 2 ? netWorthSeries[netWorthSeries.length - 2].balance : nwTotal;
  const netWorthChange30d = nwTotal - prior;

  // forecast combined series (last 12 actual + future band)
  const actualTail = netWorthSeries.slice(-12);
  const forecastPts: ForecastPointDTO[] = actualTail.map((p) => ({
    month: p.date.slice(0, 7),
    actual: p.balance,
  }));
  if (forecastPts.length) {
    const last = forecastPts[forecastPts.length - 1];
    last.realistic = nwTotal;
    last.best = nwTotal;
    last.worst = nwTotal;
  }
  for (const m of forecast.months) {
    forecastPts.push({ month: m.month, realistic: m.realistic, best: m.best, worst: m.worst });
  }

  // anomalies (recent flagged)
  const anomalyTxns = txns
    .filter((t) => t.isAnomaly && t.date >= daysAgoISO(150))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);
  const anomalies: AnomalyDTO[] = anomalyTxns.map((t) => {
    const c = t.categoryId ? catById.get(t.categoryId) : null;
    const mg = catMag.get(t.categoryId ?? -1);
    const mean = mg && mg.n ? mg.sum / mg.n : -t.amount;
    return {
      id: t.id,
      date: t.date,
      merchant: t.merchant,
      description: t.description,
      amount: t.amount,
      categoryName: c?.name ?? null,
      categoryColor: c?.color ?? null,
      deviation: mean ? Math.round((-t.amount / mean) * 10) / 10 : 1,
    };
  });

  // upcoming subscriptions
  const subs = await db
    .select()
    .from(recurringSubscriptions)
    .where(eq(recurringSubscriptions.status, "active"));
  const upcoming = subs
    .filter((s) => s.nextExpected)
    .sort((a, b) => (a.nextExpected! < b.nextExpected! ? -1 : 1))
    .slice(0, 6)
    .map((s) => {
      const c = s.categoryId ? catById.get(s.categoryId) : null;
      return {
        id: s.id,
        merchant: s.merchant,
        amount: s.amount,
        cadence: s.cadence,
        nextExpected: s.nextExpected,
        categoryColor: c?.color ?? null,
        icon: c?.icon ?? null,
      };
    });

  const since90 = daysAgoISO(90);
  const buckets = bucketBreakdown(txns, catById, (d) => d >= since90);
  const topCategories = spendByCategory(
    txns.filter((t) => t.date.startsWith(cm)),
    catById,
  ).slice(0, 6);

  const runwayMonths =
    forecast.avgExpense > 0 ? Math.round((liquid / forecast.avgExpense) * 10) / 10 : null;

  return {
    kpis: {
      netWorth: nwTotal,
      liquid,
      monthIncome,
      monthExpense,
      monthNet: monthIncome - monthExpense,
      savingsRate: forecast.savingsRate,
      runwayMonths,
      burnRate: forecast.avgExpense,
      avgNet: forecast.avgNet,
      netWorthChange30d,
    },
    forecast: forecastPts,
    forecastMeta: { lowConfidence: forecast.lowConfidence, monthsOfHistory: forecast.monthsOfHistory },
    anomalies,
    upcoming,
    buckets,
    topCategories,
    netWorthSeries,
    monthlyCashflow: monthlyCashflow(txns).slice(-12),
  };
}

// ----------------------------------------------------------------- SPENDING
export async function getSpending(months = 12): Promise<SpendingDTO> {
  const { txns, catById } = await loadCore();
  const cm = currentMonth();
  const prevMonth = (() => {
    const [y, m] = cm.split("-").map(Number);
    const d = new Date(y, m - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  })();

  const thisMonthTxns = txns.filter((t) => t.date.startsWith(cm));
  const categories = spendByCategory(thisMonthTxns, catById);
  const total = categories.reduce((s, c) => s + c.amount, 0);
  const prevTotal = txns
    .filter((t) => t.date.startsWith(prevMonth) && t.amount < 0 && !t.isTransfer)
    .reduce((s, t) => s - t.amount, 0);

  // monthly by category (top 8 categories, rest -> Other)
  const allMonths = monthlyCashflow(txns).map((m) => m.month).slice(-months);
  const overall = spendByCategory(
    txns.filter((t) => t.date >= allMonths[0]),
    catById,
  );
  const topCats = overall.slice(0, 8);
  const topSet = new Set(topCats.map((c) => c.id));
  const monthlyByCategory: Record<string, number | string>[] = allMonths.map((month) => {
    const row: Record<string, number | string> = { month };
    for (const c of topCats) row[c.slug] = 0;
    row["other"] = 0;
    return row;
  });
  const idx = new Map(allMonths.map((m, i) => [m, i]));
  for (const t of txns) {
    if (t.amount >= 0 || t.isTransfer) continue;
    const mk = t.date.slice(0, 7);
    const i = idx.get(mk);
    if (i === undefined) continue;
    const c = t.categoryId ? catById.get(t.categoryId) : null;
    const key = c && topSet.has(c.id) ? c.slug : "other";
    monthlyByCategory[i][key] = (monthlyByCategory[i][key] as number) + -t.amount;
  }
  const categoryKeys = [
    ...topCats.map((c) => ({ slug: c.slug, name: c.name, color: c.color })),
    { slug: "other", name: "Other", color: "#64748b" },
  ];

  // daily heatmap (last 140 days)
  const heatStart = daysAgoISO(139);
  const heatMap = new Map<string, number>();
  for (const t of txns) {
    if (t.amount >= 0 || t.isTransfer || t.date < heatStart) continue;
    heatMap.set(t.date, (heatMap.get(t.date) ?? 0) + -t.amount);
  }
  const heatmap = [...heatMap.entries()]
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // top merchants (last 90 days)
  const merchStart = daysAgoISO(90);
  const merchMap = new Map<string, { amount: number; count: number }>();
  for (const t of txns) {
    if (t.amount >= 0 || t.isTransfer || !t.merchant || t.date < merchStart) continue;
    if (!merchMap.has(t.merchant)) merchMap.set(t.merchant, { amount: 0, count: 0 });
    const e = merchMap.get(t.merchant)!;
    e.amount += -t.amount;
    e.count += 1;
  }
  const topMerchants = [...merchMap.entries()]
    .map(([merchant, v]) => ({ merchant, ...v }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 10);

  return {
    period: cm,
    total,
    prevTotal,
    categories,
    monthlyByCategory,
    categoryKeys,
    heatmap,
    topMerchants,
  };
}

// ----------------------------------------------------------------- CASHFLOW
export async function getCashflow(): Promise<CashflowDTO> {
  const { accs, txns, catById } = await loadCore();
  const nw = netWorth(accs);
  const liquid = liquidBalance(accs);
  const history = completeHistory(txns);
  const forecast = buildForecast(nw, history, 12);

  // sankey over last 30 days
  const start = daysAgoISO(30);
  const recent = txns.filter((t) => t.date >= start && !t.isTransfer);
  const income = recent.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  // bucket totals over last 30d
  let needs = 0,
    wants = 0,
    savingsSpend = 0;
  const needsCats = new Map<string, { amount: number; color: string }>();
  const wantsCats = new Map<string, { amount: number; color: string }>();
  for (const t of recent) {
    if (t.amount >= 0) continue;
    const c = t.categoryId ? catById.get(t.categoryId) : null;
    const b = c?.budgetBucket;
    const mag = -t.amount;
    const name = c?.name ?? "Other";
    const color = c?.color ?? "#64748b";
    if (b === "needs") {
      needs += mag;
      const e = needsCats.get(name) ?? { amount: 0, color };
      e.amount += mag;
      needsCats.set(name, e);
    } else if (b === "savings") {
      savingsSpend += mag;
    } else {
      wants += mag;
      const e = wantsCats.get(name) ?? { amount: 0, color };
      e.amount += mag;
      wantsCats.set(name, e);
    }
  }
  const surplus = Math.max(0, income - needs - wants - savingsSpend);

  const sankey: SankeyDTO = (() => {
    const nodes: { name: string; color?: string }[] = [];
    const links: { source: number; target: number; value: number }[] = [];
    const idx = (name: string, color?: string) => {
      let i = nodes.findIndex((n) => n.name === name);
      if (i === -1) {
        nodes.push({ name, color });
        i = nodes.length - 1;
      }
      return i;
    };
    const inc = idx("Income", "#34d399");
    const nNeeds = idx("Needs", "#22d3ee");
    const nWants = idx("Wants", "#ec4899");
    const nSave = idx("Savings", "#a78bfa");
    if (needs > 0) links.push({ source: inc, target: nNeeds, value: Math.round(needs) });
    if (wants > 0) links.push({ source: inc, target: nWants, value: Math.round(wants) });
    if (savingsSpend + surplus > 0)
      links.push({ source: inc, target: nSave, value: Math.round(savingsSpend + surplus) });
    const top = (m: Map<string, { amount: number; color: string }>, parent: number, n: number) =>
      [...m.entries()]
        .sort((a, b) => b[1].amount - a[1].amount)
        .slice(0, n)
        .forEach(([name, v]) => {
          links.push({ source: parent, target: idx(name, v.color), value: Math.round(v.amount) });
        });
    top(needsCats, nNeeds, 5);
    top(wantsCats, nWants, 6);
    return { nodes, links };
  })();

  return {
    monthly: monthlyCashflow(txns).slice(-12),
    scenarios: forecast.scenarios,
    runwayMonths:
      forecast.avgExpense > 0 ? Math.round((liquid / forecast.avgExpense) * 10) / 10 : null,
    burnRate: forecast.avgExpense,
    avgIncome: forecast.avgIncome,
    avgExpense: forecast.avgExpense,
    avgNet: forecast.avgNet,
    savingsRate: forecast.savingsRate,
    sankey,
    startBalance: nw,
  };
}

// ----------------------------------------------------------------- NET WORTH
export async function getNetWorth(): Promise<NetWorthDTO> {
  const { accs } = await loadCore();
  const snaps = await db
    .select()
    .from(balanceSnapshots)
    .orderBy(asc(balanceSnapshots.snapshotDate));
  const totals = snaps.filter((s) => s.isNetWorthTotal);
  const series = totals.map((s) => ({ date: s.snapshotDate, balance: s.balance }));

  const accMeta = accs.map((a) => ({
    id: a.id,
    name: a.name,
    color: a.color ?? "#a78bfa",
    type: a.type,
  }));
  const dates = [...new Set(snaps.filter((s) => !s.isNetWorthTotal).map((s) => s.snapshotDate))].sort();
  const perAccount: Record<string, number | string>[] = dates.map((date) => {
    const row: Record<string, number | string> = { date };
    for (const a of accMeta) row[a.name] = 0;
    return row;
  });
  const rowByDate = new Map(perAccount.map((r) => [r.date as string, r]));
  const nameById = new Map(accMeta.map((a) => [a.id, a.name]));
  for (const s of snaps) {
    if (s.isNetWorthTotal || s.accountId == null) continue;
    const row = rowByDate.get(s.snapshotDate);
    const name = nameById.get(s.accountId);
    if (row && name) row[name] = s.balance;
  }

  const inv = loadInvestments();
  // Foreign-currency portfolios are excluded from the NZD net-worth roll-up
  // (see getDashboard) — they surface on /investments in their own currency.
  const invInNw = inv.available && inv.inBaseCurrency;
  const composition = accs.map((a) => ({
    name: a.name,
    value: a.currentBalance,
    color: a.color ?? "#a78bfa",
    type: a.type,
  }));
  if (invInNw) {
    composition.push({
      name: "Investments",
      value: inv.totalValue,
      color: "#34d399",
      type: "investment",
    });
  }

  const mergedSeries = invInNw
    ? series.map((p) => ({
        date: p.date,
        balance: p.balance + investmentValueAt(inv.history, p.date),
      }))
    : series;
  const current = netWorth(accs) + (invInNw ? inv.totalValue : 0);
  const first = mergedSeries[0]?.balance ?? current;
  return {
    series: mergedSeries,
    perAccount,
    accounts: accMeta.map((a) => ({ name: a.name, color: a.color, type: a.type })),
    composition,
    current,
    change: current - first,
    changePct: first ? ((current - first) / Math.abs(first)) * 100 : 0,
  };
}

// ----------------------------------------------------------------- INVESTMENTS
export async function getInvestments(): Promise<InvestmentsDTO> {
  return loadInvestments();
}

// ----------------------------------------------------------------- ACCOUNTS
export async function getAccounts(): Promise<AccountDTO[]> {
  const { accs } = await loadCore();
  const snaps = await db
    .select()
    .from(balanceSnapshots)
    .orderBy(asc(balanceSnapshots.snapshotDate));
  const byAcc = new Map<number, number[]>();
  for (const s of snaps) {
    if (s.accountId == null) continue;
    if (!byAcc.has(s.accountId)) byAcc.set(s.accountId, []);
    byAcc.get(s.accountId)!.push(s.balance);
  }
  return accs.map((a) => {
    const spark = (byAcc.get(a.id) ?? []).slice(-12);
    const prev = spark.length >= 2 ? spark[spark.length - 2] : a.currentBalance;
    return {
      id: a.id,
      name: a.name,
      institution: a.institution,
      type: a.type,
      currency: a.currency,
      balance: a.currentBalance,
      color: a.color,
      source: a.source,
      sparkline: spark.length ? spark : [a.currentBalance],
      change30d: a.currentBalance - prev,
    };
  });
}

// ----------------------------------------------------------------- TRANSACTIONS
export interface TxnFilters {
  accountId?: number;
  categoryId?: number;
  search?: string;
  type?: "income" | "expense" | "transfer";
  flag?: "recurring" | "anomaly";
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export async function getTransactions(f: TxnFilters): Promise<TransactionPageDTO> {
  const page = Math.max(1, f.page ?? 1);
  const pageSize = Math.min(200, f.pageSize ?? 50);
  const transferCatId =
    (
      await db
        .select({ id: categoriesT.id })
        .from(categoriesT)
        .where(eq(categoriesT.slug, TRANSFERS_SLUG))
        .limit(1)
    )[0]?.id ?? null;
  const conds = [];
  if (f.accountId) conds.push(eq(txnsT.accountId, f.accountId));
  if (f.categoryId) conds.push(eq(txnsT.categoryId, f.categoryId));
  if (f.dateFrom) conds.push(gte(txnsT.date, f.dateFrom));
  if (f.dateTo) conds.push(lte(txnsT.date, f.dateTo));
  if (f.search) {
    const s = `%${f.search}%`;
    conds.push(or(like(txnsT.description, s), like(txnsT.merchant, s), like(txnsT.rawDescription, s)));
  }
  if (f.type === "income") conds.push(gte(txnsT.amount, 1));
  if (f.type === "expense") conds.push(lte(txnsT.amount, -1));
  if (f.type === "transfer")
    conds.push(
      transferCatId != null
        ? or(eq(txnsT.isTransfer, true), eq(txnsT.categoryId, transferCatId))
        : eq(txnsT.isTransfer, true),
    );
  if (f.flag === "recurring") conds.push(eq(txnsT.isRecurring, true));
  if (f.flag === "anomaly") conds.push(eq(txnsT.isAnomaly, true));
  const where = conds.length ? and(...conds) : undefined;

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(txnsT)
    .where(where);

  const rows = await db
    .select()
    .from(txnsT)
    .where(where)
    .orderBy(desc(txnsT.date), desc(txnsT.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const [accs, cats] = await Promise.all([
    db.select().from(accountsT),
    db.select().from(categoriesT),
  ]);
  const accById = new Map(accs.map((a) => [a.id, a]));
  const catById = new Map(cats.map((c) => [c.id, c]));

  const dto: TransactionDTO[] = rows.map((t) => {
    const a = accById.get(t.accountId);
    const c = t.categoryId ? catById.get(t.categoryId) : null;
    return {
      id: t.id,
      date: t.date,
      description: t.description,
      merchant: t.merchant,
      amount: t.amount,
      currency: t.currency,
      accountId: t.accountId,
      accountName: a?.name ?? "—",
      accountColor: a?.color ?? null,
      categoryId: t.categoryId,
      categoryName: c?.name ?? null,
      categoryColor: c?.color ?? null,
      categoryIcon: c?.icon ?? null,
      isRecurring: t.isRecurring,
      isTransfer: t.isTransfer || (transferCatId != null && t.categoryId === transferCatId),
      isAnomaly: t.isAnomaly,
    };
  });

  return { rows: dto, total: Number(total), page, pageSize };
}

// ----------------------------------------------------------------- SUBSCRIPTIONS
export async function getSubscriptions(): Promise<SubscriptionsDTO> {
  const [subs, cats] = await Promise.all([
    db.select().from(recurringSubscriptions).orderBy(desc(recurringSubscriptions.amount)),
    db.select().from(categoriesT),
  ]);
  const catById = new Map(cats.map((c) => [c.id, c]));
  const active = subs.filter((s) => s.status !== "cancelled");
  const dto = subs.map((s) => {
    const c = s.categoryId ? catById.get(s.categoryId) : null;
    return {
      id: s.id,
      merchant: s.merchant,
      amount: s.amount,
      amountVariance: s.amountVariance,
      cadence: s.cadence,
      nextExpected: s.nextExpected,
      lastSeen: s.lastSeen,
      status: s.status,
      confidence: s.confidence,
      categoryName: c?.name ?? null,
      categoryColor: c?.color ?? null,
      icon: c?.icon ?? null,
      monthlyEquivalent: Math.round(cadenceMonthly(s.cadence, s.amount)),
    };
  });
  const totalMonthly = active.reduce((s, x) => s + cadenceMonthly(x.cadence, x.amount), 0);
  const cadenceMap = new Map<string, { count: number; monthly: number }>();
  for (const s of active) {
    if (!cadenceMap.has(s.cadence)) cadenceMap.set(s.cadence, { count: 0, monthly: 0 });
    const e = cadenceMap.get(s.cadence)!;
    e.count += 1;
    e.monthly += cadenceMonthly(s.cadence, s.amount);
  }
  return {
    subscriptions: dto,
    totalMonthly: Math.round(totalMonthly),
    totalAnnual: Math.round(totalMonthly * 12),
    byCadence: [...cadenceMap.entries()].map(([cadence, v]) => ({
      cadence,
      count: v.count,
      monthly: Math.round(v.monthly),
    })),
  };
}

// ----------------------------------------------------------------- GOALS
export async function getGoals(): Promise<GoalDTO[]> {
  const goals = await db.select().from(goalsT).orderBy(asc(goalsT.id));
  return goals.map((g) => {
    const proj = projectGoalCompletion(
      g.targetAmount,
      g.currentAmount,
      g.monthlyContribution,
      g.targetDate,
    );
    return {
      id: g.id,
      name: g.name,
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      targetDate: g.targetDate,
      monthlyContribution: g.monthlyContribution,
      color: g.color,
      icon: g.icon,
      status: g.status,
      pct: g.targetAmount ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0,
      monthsToGoal: proj.monthsToGoal,
      projectedDate: proj.projectedDate,
      onTrack: proj.onTrack,
    };
  });
}

// ----------------------------------------------------------------- BUDGETS
export async function getBudgets(): Promise<BudgetsDTO> {
  const { txns, catById } = await loadCore();
  const cm = currentMonth();
  const budgets = await db.select().from(budgetsT);

  const spentByCat = new Map<number, number>();
  for (const t of txns) {
    if (t.amount >= 0 || t.isTransfer || !t.date.startsWith(cm) || !t.categoryId) continue;
    spentByCat.set(t.categoryId, (spentByCat.get(t.categoryId) ?? 0) + -t.amount);
  }

  const dto = budgets
    .map((b) => {
      const c = catById.get(b.categoryId);
      const spent = spentByCat.get(b.categoryId) ?? 0;
      return {
        id: b.id,
        categoryId: b.categoryId,
        categoryName: c?.name ?? "—",
        categoryColor: c?.color ?? "#a78bfa",
        categoryIcon: c?.icon ?? null,
        period: b.period,
        amount: b.amount,
        spent,
        pct: b.amount ? (spent / b.amount) * 100 : 0,
        remaining: b.amount - spent,
        bucket: c?.budgetBucket ?? null,
      };
    })
    .sort((a, b) => b.pct - a.pct);

  return {
    budgets: dto,
    totalBudget: dto.reduce((s, b) => s + b.amount, 0),
    totalSpent: dto.reduce((s, b) => s + b.spent, 0),
    buckets: bucketBreakdown(txns, catById, (d) => d.startsWith(cm)),
  };
}

// ----------------------------------------------------------------- CATEGORIES
export async function getCategories(): Promise<CategoryDTO[]> {
  const cats = await db.select().from(categoriesT).orderBy(asc(categoriesT.sortOrder));
  return cats.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    color: c.color,
    icon: c.icon,
    bucket: c.budgetBucket,
    isIncome: c.isIncome,
  }));
}
