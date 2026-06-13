import { sql } from "drizzle-orm";
import {
  sqliteTable,
  integer,
  text,
  real,
  index,
} from "drizzle-orm/sqlite-core";

/**
 * Aurora schema. Money is stored as SIGNED INTEGER CENTS everywhere
 * (negative = expense / outflow, positive = income / inflow) to avoid
 * floating-point drift when summing thousands of transactions.
 */

export const SOURCES = ["anz_csv", "revolut_csv", "dosh_csv", "akahu", "manual"] as const;
export type Source = (typeof SOURCES)[number];

export const ACCOUNT_TYPES = [
  "checking",
  "savings",
  "credit",
  "investment",
  "cash",
] as const;

export const BUDGET_BUCKETS = ["needs", "wants", "savings", "income"] as const;
export type BudgetBucket = (typeof BUDGET_BUCKETS)[number];

export const CADENCES = [
  "weekly",
  "fortnightly",
  "monthly",
  "quarterly",
  "annual",
] as const;
export type Cadence = (typeof CADENCES)[number];

// ---------------------------------------------------------------------------

export const accounts = sqliteTable("accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  institution: text("institution").notNull(),
  type: text("type", { enum: ACCOUNT_TYPES }).notNull(),
  currency: text("currency").notNull().default("NZD"),
  source: text("source", { enum: SOURCES }).notNull().default("manual"),
  // Akahu account `_id` (null for CSV/manual) — the live-sync seam hook.
  externalId: text("external_id"),
  currentBalance: integer("current_balance").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  displayOrder: integer("display_order").notNull().default(0),
  color: text("color"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  parentId: integer("parent_id"),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  icon: text("icon"),
  color: text("color").notNull().default("#a78bfa"),
  // 50/30/20 projection lives here.
  budgetBucket: text("budget_bucket", { enum: BUDGET_BUCKETS }),
  isIncome: integer("is_income", { mode: "boolean" }).notNull().default(false),
  isSystem: integer("is_system", { mode: "boolean" }).notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const transactions = sqliteTable(
  "transactions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accountId: integer("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    hash: text("hash").notNull().unique(),
    date: text("date").notNull(), // YYYY-MM-DD (value date)
    postedDate: text("posted_date"),
    amount: integer("amount").notNull(), // signed cents
    currency: text("currency").notNull().default("NZD"),
    baseAmount: integer("base_amount"), // NZD cents
    fxRate: real("fx_rate"),
    description: text("description").notNull(), // cleaned
    rawDescription: text("raw_description").notNull(), // untouched source string
    merchant: text("merchant"),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    categorySource: text("category_source", {
      enum: ["rule", "manual", "ml", "uncategorized"],
    })
      .notNull()
      .default("uncategorized"),
    isRecurring: integer("is_recurring", { mode: "boolean" })
      .notNull()
      .default(false),
    isTransfer: integer("is_transfer", { mode: "boolean" })
      .notNull()
      .default(false),
    isAnomaly: integer("is_anomaly", { mode: "boolean" })
      .notNull()
      .default(false),
    balanceAfter: integer("balance_after"),
    tranType: text("tran_type"),
    bankReference: text("bank_reference"),
    importBatchId: integer("import_batch_id"),
    notes: text("notes"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    index("idx_txn_account_date").on(t.accountId, t.date),
    index("idx_txn_category").on(t.categoryId),
    index("idx_txn_merchant").on(t.merchant),
    index("idx_txn_date").on(t.date),
  ],
);

export const budgets = sqliteTable("budgets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
  period: text("period", { enum: ["weekly", "fortnightly", "monthly"] })
    .notNull()
    .default("monthly"),
  periodStart: text("period_start").notNull(),
  amount: integer("amount").notNull(), // cents
  method: text("method", {
    enum: ["zero_based", "50_30_20", "envelope", "none"],
  })
    .notNull()
    .default("zero_based"),
  rollover: integer("rollover", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const goals = sqliteTable("goals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  targetAmount: integer("target_amount").notNull(), // cents
  currentAmount: integer("current_amount").notNull().default(0),
  targetDate: text("target_date"),
  monthlyContribution: integer("monthly_contribution"), // cents
  linkedAccountId: integer("linked_account_id"),
  categoryId: integer("category_id"),
  color: text("color"),
  icon: text("icon"),
  status: text("status", { enum: ["active", "paused", "completed"] })
    .notNull()
    .default("active"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const recurringSubscriptions = sqliteTable("recurring_subscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  merchant: text("merchant").notNull(),
  categoryId: integer("category_id"),
  amount: integer("amount").notNull(), // typical cents (positive magnitude)
  amountVariance: integer("amount_variance").notNull().default(0),
  cadence: text("cadence", { enum: CADENCES }).notNull(),
  nextExpected: text("next_expected"),
  lastSeen: text("last_seen"),
  accountId: integer("account_id"),
  status: text("status", { enum: ["candidate", "active", "cancelled"] })
    .notNull()
    .default("candidate"),
  confidence: real("confidence").notNull().default(0),
  sampleTxnIds: text("sample_txn_ids", { mode: "json" }).$type<number[]>(),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const balanceSnapshots = sqliteTable(
  "balance_snapshots",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    snapshotDate: text("snapshot_date").notNull(),
    accountId: integer("account_id"), // null => aggregate / net-worth total
    balance: integer("balance").notNull(), // NZD cents
    isNetWorthTotal: integer("is_net_worth_total", { mode: "boolean" })
      .notNull()
      .default(false),
  },
  (t) => [index("idx_snap_date").on(t.snapshotDate)],
);

export const categoryRules = sqliteTable("category_rules", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  matchType: text("match_type", {
    enum: ["merchant_exact", "keyword", "regex", "amount_sign"],
  }).notNull(),
  pattern: text("pattern").notNull(),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
  priority: integer("priority").notNull().default(0),
  isUserDefined: integer("is_user_defined", { mode: "boolean" })
    .notNull()
    .default(false),
  hitCount: integer("hit_count").notNull().default(0),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const importBatches = sqliteTable("import_batches", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  source: text("source", { enum: SOURCES }).notNull(),
  accountId: integer("account_id"),
  fileName: text("file_name"),
  rowsTotal: integer("rows_total").notNull().default(0),
  rowsImported: integer("rows_imported").notNull().default(0),
  rowsDuplicate: integer("rows_duplicate").notNull().default(0),
  rowsSkipped: integer("rows_skipped").notNull().default(0),
  dateRangeStart: text("date_range_start"),
  dateRangeEnd: text("date_range_end"),
  status: text("status", {
    enum: ["pending", "completed", "failed", "reverted"],
  })
    .notNull()
    .default("pending"),
  errorLog: text("error_log", { mode: "json" }).$type<string[]>(),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const userSettings = sqliteTable("user_settings", {
  key: text("key").primaryKey(),
  value: text("value"),
});

// ---------------------------------------------------------------------------
// Inferred types

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type Budget = typeof budgets.$inferSelect;
export type Goal = typeof goals.$inferSelect;
export type RecurringSubscription = typeof recurringSubscriptions.$inferSelect;
export type BalanceSnapshot = typeof balanceSnapshots.$inferSelect;
export type CategoryRule = typeof categoryRules.$inferSelect;
export type ImportBatch = typeof importBatches.$inferSelect;
