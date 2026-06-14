/**
 * Seeds ONLY the category set + auto-categorization rules — no demo data, no
 * wiping. Safe to run on a database that already holds your real imported
 * transactions (unlike `npm run seed`, which deletes everything and rebuilds
 * ~2 years of demo data).
 *
 *   npm run seed:categories            # seeds data/db.sqlite
 *   npm run seed:categories -- <path>  # seed a specific DB file
 *
 * Idempotent:
 *  - categories are upserted by slug (re-running refreshes name/icon/colour);
 *  - seed rules are only inserted when missing (your learned/user rules are
 *    never touched);
 *  - any transaction still marked `uncategorized` is re-run through the rule
 *    engine and tagged when a rule matches — manual/rule rows are left alone.
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import * as schema from "../src/lib/db/schema";
import { CATEGORY_SEED, RULE_SEED } from "../src/lib/finance/categories";
import { categorize, sortRules, type RuleLike } from "../src/lib/finance/categorize";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");
// Default to the app's canonical DB; allow an explicit path for other envs.
const dbPath = process.argv[2] ? path.resolve(process.argv[2]) : path.join(dataDir, "db.sqlite");

if (!fs.existsSync(dbPath)) {
  console.error(
    `No database at ${dbPath}.\nRun \`npx drizzle-kit push\` first to create the schema.`,
  );
  process.exit(1);
}

const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite, { schema });

// 1. Categories — upsert by unique slug (keeps ids stable across re-runs).
for (let i = 0; i < CATEGORY_SEED.length; i++) {
  const c = CATEGORY_SEED[i];
  db.insert(schema.categories)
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
    .onConflictDoUpdate({
      target: schema.categories.slug,
      set: {
        name: c.name,
        icon: c.icon,
        color: c.color,
        budgetBucket: c.bucket ?? null,
        isIncome: !!c.isIncome,
        sortOrder: i,
      },
    })
    .run();
}

const cats = db.select().from(schema.categories).all();
const catIdBySlug = new Map(cats.map((c) => [c.slug, c.id]));

// 2. Rules — add any missing seed rules; never touch existing/learned ones.
const existingRules = db.select().from(schema.categoryRules).all();
const seen = new Set(existingRules.map((r) => `${r.matchType}:${r.pattern.toLowerCase()}`));
let rulesAdded = 0;
for (const r of RULE_SEED) {
  const catId = catIdBySlug.get(r.slug);
  if (!catId) continue;
  const matchType = r.matchType ?? "keyword";
  const key = `${matchType}:${r.pattern.toLowerCase()}`;
  if (seen.has(key)) continue;
  db.insert(schema.categoryRules)
    .values({
      matchType,
      pattern: r.pattern,
      categoryId: catId,
      priority: r.priority ?? 10,
      isUserDefined: false,
    })
    .run();
  seen.add(key);
  rulesAdded++;
}

// 3. Re-categorize transactions that were imported while no rules existed.
const sortedRules: RuleLike[] = sortRules(
  db
    .select()
    .from(schema.categoryRules)
    .all()
    .map((r) => ({
      matchType: r.matchType,
      pattern: r.pattern,
      categoryId: r.categoryId,
      priority: r.priority,
      hitCount: r.hitCount,
    })),
);

const uncategorized = db
  .select()
  .from(schema.transactions)
  .where(eq(schema.transactions.categorySource, "uncategorized"))
  .all();

let recategorized = 0;
for (const t of uncategorized) {
  const catId = categorize(
    { description: t.description ?? "", merchant: t.merchant, amount: t.amount },
    sortedRules,
  );
  if (catId != null) {
    db.update(schema.transactions)
      .set({ categoryId: catId, categorySource: "rule" })
      .where(eq(schema.transactions.id, t.id))
      .run();
    recategorized++;
  }
}

console.log(`Database: ${dbPath}`);
console.log(`Categories: ${CATEGORY_SEED.length} ensured (${cats.length} total in DB)`);
console.log(`Rules: ${rulesAdded} added (${RULE_SEED.length} in seed set)`);
console.log(
  `Transactions: ${recategorized}/${uncategorized.length} previously-uncategorized rows auto-categorized` +
    (uncategorized.length - recategorized > 0
      ? ` (${uncategorized.length - recategorized} still need a category — set them on the Transactions page)`
      : ""),
);
