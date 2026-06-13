/**
 * Seeds Aurora with ~2 years of realistic NZ demo data across ANZ + Revolut
 * accounts so every chart and every intelligence engine (forecast, recurring,
 * anomaly, budgets, goals) has real history on first run.
 *
 *   npm run seed
 *
 * Idempotent: wipes and regenerates. Uses a fixed PRNG seed for stable data.
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import * as schema from "../src/lib/db/schema";
import { CATEGORY_SEED, RULE_SEED } from "../src/lib/finance/categories";
import { extractMerchant } from "../src/lib/finance/merchant";
import { detectRecurring } from "../src/lib/finance/recurring";
import { detectAnomalies } from "../src/lib/finance/anomaly";
import { matchTransfers } from "../src/lib/finance/transfers";
import { buildBalanceSnapshots } from "../src/lib/finance/snapshots";
import { txnHash } from "../src/lib/sources/types";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const dbPath = path.join(dataDir, "db.sqlite");
const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite, { schema });

// ---------------------------------------------------------------- PRNG + utils
function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20260613);
const rand = (min: number, max: number) => min + rng() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));
const pick = <T>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
const chance = (p: number) => rng() < p;
const cents = (dollars: number) => Math.round(dollars * 100);
const jitter = (base: number, pct: number) => Math.round(base * (1 + rand(-pct, pct)));

const iso = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

const today = new Date();
today.setHours(0, 0, 0, 0);
const start = new Date(today);
start.setMonth(start.getMonth() - 24);
start.setDate(1);

// Winter (May–Aug) power bills run higher in NZ.
const seasonalPower = (d: Date) => {
  const m = d.getMonth(); // 0=Jan
  return m >= 4 && m <= 7 ? rand(1.25, 1.55) : rand(0.78, 1.05);
};

// ---------------------------------------------------------------- generation
interface Gen {
  accountKey: string;
  date: string;
  amount: number; // signed cents
  raw: string;
  slug: string;
  currency?: string;
}
const txnsGen: Gen[] = [];
const push = (g: Gen) => txnsGen.push(g);

const EVERYDAY = "everyday";
const SAVINGS = "savings";
const VISA = "visa";
const REVOLUT = "revolut";

function cardAccount(): string {
  return rng() < 0.6 ? VISA : EVERYDAY;
}

// ---- Income: fortnightly salary into Everyday ----
{
  // first payday: a Thursday on/after start
  const d = new Date(start);
  while (d.getDay() !== 4) d.setDate(d.getDate() + 1);
  while (d <= today) {
    push({
      accountKey: EVERYDAY,
      date: iso(d),
      amount: jitter(cents(3520), 0.012),
      raw: "SALARY SKYLAB SYSTEMS LTD",
      slug: "salary",
    });
    d.setDate(d.getDate() + 14);
  }
}
// one-off extra income
push({ accountKey: EVERYDAY, date: iso(addDays(today, -421)), amount: cents(1184.5), raw: "TAX REFUND IRD", slug: "other-income" });
push({ accountKey: EVERYDAY, date: iso(addDays(today, -298)), amount: cents(2500), raw: "PERFORMANCE BONUS SKYLAB SYSTEMS", slug: "salary" });
push({ accountKey: EVERYDAY, date: iso(addDays(today, -118)), amount: cents(640), raw: "REFUND TRADEME MARKETPLACE", slug: "other-income" });

// ---- Weekly rent (Everyday) ----
{
  const d = new Date(start);
  while (d.getDay() !== 1) d.setDate(d.getDate() + 1); // Monday
  while (d <= today) {
    push({ accountKey: EVERYDAY, date: iso(d), amount: -cents(565), raw: "AUTOMATIC PAYMENT RENT 14 GREY ST", slug: "rent" });
    d.setDate(d.getDate() + 7);
  }
}

// ---- Monthly recurring bills + subscriptions ----
interface Monthly {
  slug: string;
  raw: string;
  amount: number; // dollars
  vary: number; // pct
  account: string;
  day: number;
  startMonthsAgo?: number;
  seasonal?: boolean;
}
const monthlies: Monthly[] = [
  { slug: "utilities", raw: "CONTACT ENERGY", amount: 145, vary: 0.05, account: EVERYDAY, day: 8, seasonal: true },
  { slug: "internet-phone", raw: "2DEGREES BROADBAND", amount: 85, vary: 0, account: EVERYDAY, day: 3 },
  { slug: "internet-phone", raw: "ONE NZ MOBILE PLAN", amount: 45, vary: 0, account: EVERYDAY, day: 19 },
  { slug: "insurance", raw: "AA INSURANCE CAR POLICY", amount: 82.4, vary: 0, account: EVERYDAY, day: 12 },
  { slug: "insurance", raw: "SOUTHERN CROSS HEALTH", amount: 64.9, vary: 0, account: EVERYDAY, day: 26 },
  { slug: "fitness", raw: "LES MILLS CITY", amount: 109, vary: 0, account: EVERYDAY, day: 2 },
  { slug: "subscriptions", raw: "NETFLIX.COM", amount: 25.99, vary: 0, account: VISA, day: 14 },
  { slug: "subscriptions", raw: "SPOTIFY P1ABCDE", amount: 14.99, vary: 0, account: VISA, day: 7 },
  { slug: "subscriptions", raw: "APPLE.COM/BILL ICLOUD", amount: 4.99, vary: 0, account: VISA, day: 21 },
  { slug: "subscriptions", raw: "DISNEY PLUS", amount: 15.99, vary: 0, account: VISA, day: 17, startMonthsAgo: 8 },
  { slug: "subscriptions", raw: "OPENAI CHATGPT SUBSCRIPTION", amount: 32.0, vary: 0, account: REVOLUT, day: 23, startMonthsAgo: 7 },
  { slug: "subscriptions", raw: "YOUTUBE PREMIUM", amount: 18.99, vary: 0, account: REVOLUT, day: 11 },
];
for (const m of monthlies) {
  const d = new Date(start);
  d.setDate(m.day);
  const startFrom = m.startMonthsAgo
    ? (() => {
        const s = new Date(today);
        s.setMonth(s.getMonth() - m.startMonthsAgo);
        return s;
      })()
    : start;
  while (d <= today) {
    if (d >= startFrom && d >= start) {
      let amt = m.amount;
      if (m.seasonal) amt = amt * seasonalPower(d);
      else if (m.vary) amt = amt * (1 + rand(-m.vary, m.vary));
      push({ accountKey: m.account, date: iso(d), amount: -jitter(cents(amt), 0), raw: m.raw, slug: m.slug });
    }
    d.setMonth(d.getMonth() + 1);
  }
}

// ---- Variable daily spending ----
interface VarCat {
  slug: string;
  prob: number; // per day
  min: number;
  max: number;
  merchants: string[];
  account?: () => string;
}
const grocers = ["COUNTDOWN PONSONBY", "NEW WORLD METRO", "PAK N SAVE MT ALBERT", "FOUR SQUARE GREY LYNN", "COUNTDOWN GREY LYNN", "FRESHCHOICE NELSON ST"];
const fuels = ["Z ENERGY GREY LYNN", "BP CONNECT NEWTON", "GULL KHYBER PASS", "MOBIL SYMONDS ST", "CALTEX GREENLANE"];
const cafes = ["MOJO COFFEE", "COLUMBUS COFFEE", "THE COFFEE CLUB", "STARBUCKS QUEEN ST", "KOKAKO CAFE", "ESPRESSO WORKSHOP", "BESTIES CAFE"];
const eats = ["UBER EATS", "HELL PIZZA", "BURGER FUEL", "SUSHI ZONE", "NANDOS NEWMARKET", "DOMINOS PIZZA", "THAI ORCHID", "WAGAMAMA", "FORT GREENE"];
const shops = ["KMART SYLVIA PARK", "THE WAREHOUSE", "UNIQLO QUEEN ST", "MECCA NEWMARKET", "JB HI-FI", "COTTON ON", "GLASSONS", "REBEL SPORT"];
const ents = ["EVENT CINEMAS", "STEAM GAMES", "HOYTS", "ITICKET EVENT", "NINTENDO ESHOP"];
const health = ["UNICHEM PHARMACY", "CHEMIST WAREHOUSE", "LIFE PHARMACY", "WHITE CROSS MEDICAL"];
const transport = ["AT HOP TOP UP", "UBER TRIP", "AT HOP TOP UP", "ZOOMY RIDE"];
const homeM = ["BUNNINGS WAREHOUSE", "MITRE 10 MEGA", "PLACEMAKERS", "FREEDOM FURNITURE"];
const personal = ["JUST CUTS", "RODNEY WAYNE", "THE BARBER SHOP"];
const travelM = ["AIR NEW ZEALAND", "BOOKING.COM", "AIRBNB", "JETSTAR", "HOUSE OF TRAVEL"];

const varCats: VarCat[] = [
  { slug: "groceries", prob: 0.3, min: 24, max: 155, merchants: grocers, account: cardAccount },
  { slug: "fuel", prob: 0.1, min: 52, max: 92, merchants: fuels, account: cardAccount },
  { slug: "cafe", prob: 0.4, min: 4.5, max: 15, merchants: cafes, account: cardAccount },
  { slug: "eating-out", prob: 0.19, min: 18, max: 78, merchants: eats, account: cardAccount },
  { slug: "shopping", prob: 0.085, min: 20, max: 195, merchants: shops, account: cardAccount },
  { slug: "entertainment", prob: 0.055, min: 14, max: 78, merchants: ents, account: cardAccount },
  { slug: "health", prob: 0.06, min: 9, max: 65, merchants: health, account: cardAccount },
  { slug: "transport", prob: 0.16, min: 12, max: 42, merchants: transport, account: () => EVERYDAY },
  { slug: "home", prob: 0.05, min: 16, max: 180, merchants: homeM, account: cardAccount },
  { slug: "personal-care", prob: 0.022, min: 32, max: 68, merchants: personal, account: cardAccount },
  { slug: "travel", prob: 0.018, min: 45, max: 280, merchants: travelM, account: () => pick([VISA, REVOLUT]) },
];

for (let d = new Date(start); d <= today; d = addDays(d, 1)) {
  const dow = d.getDay();
  for (const c of varCats) {
    let p = c.prob;
    // a little weekend lift for discretionary
    if ((dow === 5 || dow === 6) && ["eating-out", "cafe", "entertainment", "shopping"].includes(c.slug)) p *= 1.5;
    if (chance(p)) {
      const amt = cents(rand(c.min, c.max));
      push({
        accountKey: c.account ? c.account() : cardAccount(),
        date: iso(d),
        amount: -amt,
        raw: pick(c.merchants),
        slug: c.slug,
      });
    }
  }
}

// ---- Revolut everyday spend (online + eating out), kept modest vs top-ups ----
const revEats = ["UBER EATS", "DOORDASH", "WAGAMAMA AKL", "FORT GREENE", "GONG CHA"];
const revShop = ["AMAZON MARKETPLACE", "ALIEXPRESS", "ASOS ONLINE", "THE ICONIC", "STEAM GAMES"];
for (let d = new Date(start); d <= today; d = addDays(d, 1)) {
  if (chance(0.06)) push({ accountKey: REVOLUT, date: iso(d), amount: -cents(rand(14, 48)), raw: pick(revEats), slug: "eating-out" });
  if (chance(0.03)) push({ accountKey: REVOLUT, date: iso(d), amount: -cents(rand(18, 85)), raw: pick(revShop), slug: "shopping" });
}

// ---- One-off anomalies (large, irregular) ----
// Big one-offs spread across the 2 years (older), medium ones kept recent so
// the dashboard "Signals" strip stays populated without wrecking the recent
// savings rate.
const anomalies: [number, number, string, string, string][] = [
  [-470, 1685.0, "AIR NEW ZEALAND FLIGHTS", "travel", VISA],
  [-610, 2399.0, "NOEL LEEMING LAPTOP", "shopping", VISA],
  [-520, 1180.0, "MIDAS AUTOCARE WOF SERVICE", "transport", VISA],
  [-300, 1240.0, "DR REPAIRS PLUMBING", "home", EVERYDAY],
  [-120, 890.0, "QUAY DENTAL CARE", "health", VISA],
  [-135, 540.0, "AIRBNB QUEENSTOWN", "travel", REVOLUT],
  [-75, 320.0, "TICKETMASTER CONCERT", "entertainment", VISA],
  [-58, 640.0, "VETORA VET CLINIC", "health", EVERYDAY],
];
for (const [daysAgo, amt, raw, slug, acc] of anomalies) {
  push({ accountKey: acc, date: iso(addDays(today, daysAgo)), amount: -cents(amt), raw, slug });
}

// ---- Monthly transfers (matched pairs => excluded from spend) ----
function eachMonthStart(cb: (d: Date) => void) {
  const d = new Date(start);
  d.setDate(1);
  while (d <= today) {
    cb(new Date(d));
    d.setMonth(d.getMonth() + 1);
  }
}
// pay-yourself-first to savings
eachMonthStart((d) => {
  const day = new Date(d);
  day.setDate(2);
  if (day > today) return;
  push({ accountKey: EVERYDAY, date: iso(day), amount: -cents(1400), raw: "TRANSFER TO ONLINE SAVER", slug: "savings-transfer" });
  push({ accountKey: SAVINGS, date: iso(day), amount: cents(1400), raw: "TRANSFER FROM EVERYDAY", slug: "transfers" });
});
// Revolut top-ups
eachMonthStart((d) => {
  const day = new Date(d);
  day.setDate(6);
  if (day > today) return;
  push({ accountKey: EVERYDAY, date: iso(day), amount: -cents(320), raw: "TRANSFER TO REVOLUT TOPUP", slug: "transfers" });
  push({ accountKey: REVOLUT, date: iso(day), amount: cents(320), raw: "TOP-UP BY CARD *1234", slug: "transfers" });
});
// monthly savings interest
eachMonthStart((d) => {
  const day = new Date(d.getFullYear(), d.getMonth() + 1, 0); // month end
  if (day > today) return;
  const monthsIn = (d.getFullYear() - start.getFullYear()) * 12 + (d.getMonth() - start.getMonth());
  push({ accountKey: SAVINGS, date: iso(day), amount: cents(7 + monthsIn * 0.55), raw: "CREDIT INTEREST", slug: "interest" });
});

// ---- Visa monthly payoff (keeps the card bounded). Pay ~92% of prior month's
//      card purchases on the 20th of the following month. ----
{
  const byMonth = new Map<string, number>();
  for (const t of txnsGen) {
    if (t.accountKey === VISA && t.amount < 0) {
      const key = t.date.slice(0, 7);
      byMonth.set(key, (byMonth.get(key) ?? 0) + Math.abs(t.amount));
    }
  }
  for (const [key, total] of byMonth) {
    const [y, m] = key.split("-").map(Number);
    const payDate = new Date(y, m, 5); // 5th of following month (m is 1-based -> next month index)
    if (payDate > today || payDate < start) continue;
    const pay = total; // pay the statement in full each month
    push({ accountKey: EVERYDAY, date: iso(payDate), amount: -pay, raw: "VISA PAYMENT THANK YOU", slug: "transfers" });
    push({ accountKey: VISA, date: iso(payDate), amount: pay, raw: "PAYMENT RECEIVED THANK YOU", slug: "transfers" });
  }
}

// ============================================================ PERSIST
console.log(`Generated ${txnsGen.length} transactions. Writing to DB…`);

// wipe
for (const t of [
  schema.balanceSnapshots,
  schema.recurringSubscriptions,
  schema.transactions,
  schema.budgets,
  schema.goals,
  schema.categoryRules,
  schema.categories,
  schema.accounts,
  schema.importBatches,
  schema.userSettings,
]) {
  db.delete(t).run();
}

// categories
const catIdBySlug = new Map<string, number>();
for (let i = 0; i < CATEGORY_SEED.length; i++) {
  const c = CATEGORY_SEED[i];
  const [row] = db
    .insert(schema.categories)
    .values({
      name: c.name,
      slug: c.slug,
      icon: c.icon,
      color: c.color,
      budgetBucket: c.bucket ?? null,
      isIncome: !!c.isIncome,
      isSystem: true,
      sortOrder: i,
    })
    .returning({ id: schema.categories.id })
    .all();
  catIdBySlug.set(c.slug, row.id);
}

// rules
for (const r of RULE_SEED) {
  const catId = catIdBySlug.get(r.slug);
  if (!catId) continue;
  db.insert(schema.categoryRules)
    .values({
      matchType: r.matchType ?? "keyword",
      pattern: r.pattern,
      categoryId: catId,
      priority: r.priority ?? 10,
      isUserDefined: false,
    })
    .run();
}

// accounts
function makeAccount(name: string, institution: string, type: schema.Account["type"], source: schema.Source, color: string, order: number) {
  const [row] = db
    .insert(schema.accounts)
    .values({ name, institution, type, source, color, displayOrder: order, currentBalance: 0 })
    .returning({ id: schema.accounts.id })
    .all();
  return row.id;
}
const acctId: Record<string, number> = {
  [EVERYDAY]: makeAccount("ANZ Everyday", "ANZ", "checking", "anz_csv", "#22d3ee", 0),
  [SAVINGS]: makeAccount("ANZ Online Saver", "ANZ", "savings", "anz_csv", "#34d399", 1),
  [VISA]: makeAccount("ANZ Visa", "ANZ", "credit", "anz_csv", "#ec4899", 2),
  [REVOLUT]: makeAccount("Revolut", "Revolut", "checking", "revolut_csv", "#a78bfa", 3),
};
const opening: Record<string, number> = {
  [EVERYDAY]: cents(7000),
  [SAVINGS]: cents(4500),
  [VISA]: -cents(500),
  [REVOLUT]: cents(400),
};

// sort per account by date, compute running balance
const byAcct = new Map<string, Gen[]>();
for (const g of txnsGen) {
  if (!byAcct.has(g.accountKey)) byAcct.set(g.accountKey, []);
  byAcct.get(g.accountKey)!.push(g);
}

interface Built {
  accountId: number;
  date: string;
  amount: number;
  raw: string;
  description: string;
  merchant: string;
  slug: string;
  balanceAfter: number;
  hash: string;
}
const built: Built[] = [];
const currentBalance: Record<string, number> = {};
for (const [key, list] of byAcct) {
  list.sort((a, b) => a.date.localeCompare(b.date));
  let bal = opening[key];
  for (const g of list) {
    bal += g.amount;
    const { merchant, description } = extractMerchant(g.raw);
    const n = {
      date: g.date,
      amount: g.amount,
      currency: "NZD",
      description,
      rawDescription: g.raw,
      merchant,
    };
    built.push({
      accountId: acctId[key],
      date: g.date,
      amount: g.amount,
      raw: g.raw,
      description,
      merchant,
      slug: g.slug,
      balanceAfter: bal,
      hash: txnHash(acctId[key], n),
    });
  }
  currentBalance[key] = bal;
}
for (const key of Object.keys(acctId)) {
  db.update(schema.accounts).set({ currentBalance: currentBalance[key] ?? opening[key] }).where(eq(schema.accounts.id, acctId[key])).run();
}

// insert transactions (chunked), then reload with ids for detection
const dedupe = new Set<string>();
const rows = built.filter((b) => {
  if (dedupe.has(b.hash)) return false;
  dedupe.add(b.hash);
  return true;
});
for (let i = 0; i < rows.length; i += 300) {
  const part = rows.slice(i, i + 300);
  db
    .insert(schema.transactions)
    .values(
      part.map((b) => ({
        accountId: b.accountId,
        hash: b.hash,
        date: b.date,
        amount: b.amount,
        currency: "NZD",
        baseAmount: b.amount,
        description: b.description,
        rawDescription: b.raw,
        merchant: b.merchant,
        categoryId: catIdBySlug.get(b.slug) ?? catIdBySlug.get("uncategorized")!,
        categorySource: "rule" as const,
        balanceAfter: b.balanceAfter,
      })),
    )
    .run();
}

// reload with ids for detection
const all = db.select().from(schema.transactions).all();

// transfers
const transferIds = matchTransfers(all.map((t) => ({ id: t.id, accountId: t.accountId, amount: t.amount, date: t.date })));
for (const id of transferIds) db.update(schema.transactions).set({ isTransfer: true }).where(eq(schema.transactions.id, id)).run();

const nonTransfer = all.filter((t) => !transferIds.has(t.id));

// anomalies
const anomalyIds = detectAnomalies(nonTransfer.map((t) => ({ id: t.id, categoryId: t.categoryId, merchant: t.merchant, amount: t.amount, date: t.date })));
for (const id of anomalyIds) db.update(schema.transactions).set({ isAnomaly: true }).where(eq(schema.transactions.id, id)).run();

// recurring
const detected = detectRecurring(
  nonTransfer.map((t) => ({ id: t.id, merchant: t.merchant, amount: t.amount, date: t.date, accountId: t.accountId, categoryId: t.categoryId })),
);
const recurringTxnIds = new Set<number>();
for (const sub of detected) {
  db.insert(schema.recurringSubscriptions)
    .values({
      merchant: sub.merchant,
      categoryId: sub.categoryId,
      amount: sub.amount,
      amountVariance: sub.amountVariance,
      cadence: sub.cadence,
      nextExpected: sub.nextExpected,
      lastSeen: sub.lastSeen,
      accountId: sub.accountId,
      status: "active",
      confidence: sub.confidence,
      sampleTxnIds: sub.sampleTxnIds,
    })
    .run();
  sub.sampleTxnIds.forEach((id) => recurringTxnIds.add(id));
}
for (const id of recurringTxnIds) db.update(schema.transactions).set({ isRecurring: true }).where(eq(schema.transactions.id, id)).run();

// snapshots
const accsNow = db.select().from(schema.accounts).all();
const snaps = buildBalanceSnapshots(
  accsNow.map((a) => ({ id: a.id, currentBalance: a.currentBalance })),
  all.map((t) => ({ accountId: t.accountId, date: t.date, amount: t.amount })),
);
for (let i = 0; i < snaps.length; i += 300) {
  db.insert(schema.balanceSnapshots).values(snaps.slice(i, i + 300)).run();
}

// budgets (monthly, current period)
const fom = iso(new Date(today.getFullYear(), today.getMonth(), 1));
const budgetSpec: [string, number][] = [
  ["rent", 2450], ["groceries", 950], ["utilities", 175], ["internet-phone", 130],
  ["fuel", 320], ["transport", 160], ["insurance", 150], ["eating-out", 380],
  ["cafe", 180], ["shopping", 320], ["entertainment", 150], ["subscriptions", 145],
  ["health", 120], ["personal-care", 70], ["fitness", 109], ["home", 130], ["gifts", 60],
];
for (const [slug, amt] of budgetSpec) {
  const catId = catIdBySlug.get(slug);
  if (!catId) continue;
  db.insert(schema.budgets).values({ categoryId: catId, period: "monthly", periodStart: fom, amount: cents(amt), method: "zero_based" }).run();
}

// goals
const targetDate = iso(new Date(today.getFullYear(), today.getMonth() + 11, 15));
db.insert(schema.goals).values([
  { name: "Emergency Fund", targetAmount: cents(15000), currentAmount: cents(9400), monthlyContribution: cents(600), linkedAccountId: acctId[SAVINGS], categoryId: catIdBySlug.get("savings-transfer"), color: "#34d399", icon: "ShieldCheck", status: "active" },
  { name: "Japan Trip 2027", targetAmount: cents(6000), currentAmount: cents(2350), monthlyContribution: cents(350), targetDate, color: "#22d3ee", icon: "Plane", status: "active" },
  { name: "Car Upgrade Fund", targetAmount: cents(12000), currentAmount: cents(3100), monthlyContribution: cents(300), color: "#a78bfa", icon: "Car", status: "active" },
]).run();

// settings
db.insert(schema.userSettings).values([
  { key: "base_currency", value: "NZD" },
  { key: "fiscal_month_start", value: "1" },
  { key: "onboarded", value: "true" },
]).run();

console.log(`✓ Seeded:`);
console.log(`  • ${rows.length} transactions across 4 accounts`);
console.log(`  • ${detected.length} recurring subscriptions detected`);
console.log(`  • ${anomalyIds.size} anomalies flagged`);
console.log(`  • ${transferIds.size} internal transfers matched`);
console.log(`  • ${snaps.filter((s) => s.isNetWorthTotal).length} net-worth snapshots`);
console.log(`  • Net worth now: $${(accsNow.reduce((s, a) => s + a.currentBalance, 0) / 100).toLocaleString()}`);
sqlite.close();
