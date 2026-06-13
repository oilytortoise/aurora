/**
 * Data-transfer shapes returned by the API and consumed by hooks/components.
 * Types only — safe to import from both server and client.
 */

export interface MonthlyPointDTO {
  month: string;
  income: number;
  expense: number;
  net: number;
}

export interface ForecastPointDTO {
  month: string;
  actual?: number | null;
  realistic?: number | null;
  best?: number | null;
  worst?: number | null;
}

export interface CategorySpendDTO {
  id: number;
  slug: string;
  name: string;
  color: string;
  icon: string | null;
  amount: number;
  pct: number;
  count: number;
  bucket: string | null;
}

export interface BucketDTO {
  needs: number;
  wants: number;
  savings: number;
  income: number;
}

export interface AnomalyDTO {
  id: number;
  date: string;
  merchant: string | null;
  description: string;
  amount: number;
  categoryName: string | null;
  categoryColor: string | null;
  deviation: number; // x above the category norm
}

export interface UpcomingSubDTO {
  id: number;
  merchant: string;
  amount: number;
  cadence: string;
  nextExpected: string | null;
  categoryColor: string | null;
  icon: string | null;
}

export interface KpiDTO {
  netWorth: number;
  liquid: number;
  monthIncome: number;
  monthExpense: number;
  monthNet: number;
  savingsRate: number;
  runwayMonths: number | null;
  burnRate: number;
  avgNet: number;
  netWorthChange30d: number;
}

export interface DashboardDTO {
  kpis: KpiDTO;
  forecast: ForecastPointDTO[];
  forecastMeta: { lowConfidence: boolean; monthsOfHistory: number };
  anomalies: AnomalyDTO[];
  upcoming: UpcomingSubDTO[];
  buckets: BucketDTO;
  topCategories: CategorySpendDTO[];
  netWorthSeries: { date: string; balance: number }[];
  monthlyCashflow: MonthlyPointDTO[];
}

export interface AccountDTO {
  id: number;
  name: string;
  institution: string;
  type: string;
  currency: string;
  balance: number;
  color: string | null;
  source: string;
  sparkline: number[];
  change30d: number;
}

export interface NetWorthDTO {
  series: { date: string; balance: number }[];
  perAccount: Record<string, number | string>[];
  accounts: { name: string; color: string; type: string }[];
  composition: { name: string; value: number; color: string; type: string }[];
  current: number;
  change: number;
  changePct: number;
}

export interface SpendingDTO {
  period: string;
  total: number;
  prevTotal: number;
  categories: CategorySpendDTO[];
  monthlyByCategory: Record<string, number | string>[];
  categoryKeys: { slug: string; name: string; color: string }[];
  heatmap: { date: string; amount: number }[];
  topMerchants: { merchant: string; amount: number; count: number }[];
}

export interface SankeyDTO {
  nodes: { name: string; color?: string }[];
  links: { source: number; target: number; value: number }[];
}

export interface CashflowDTO {
  monthly: MonthlyPointDTO[];
  scenarios: { month: string; optimistic: number; realistic: number; pessimistic: number }[];
  runwayMonths: number | null;
  burnRate: number;
  avgIncome: number;
  avgExpense: number;
  avgNet: number;
  savingsRate: number;
  sankey: SankeyDTO;
  startBalance: number;
}

export interface TransactionDTO {
  id: number;
  date: string;
  description: string;
  merchant: string | null;
  amount: number;
  currency: string;
  accountId: number;
  accountName: string;
  accountColor: string | null;
  categoryId: number | null;
  categoryName: string | null;
  categoryColor: string | null;
  categoryIcon: string | null;
  isRecurring: boolean;
  isTransfer: boolean;
  isAnomaly: boolean;
}

export interface TransactionPageDTO {
  rows: TransactionDTO[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SubscriptionDTO {
  id: number;
  merchant: string;
  amount: number;
  amountVariance: number;
  cadence: string;
  nextExpected: string | null;
  lastSeen: string | null;
  status: string;
  confidence: number;
  categoryName: string | null;
  categoryColor: string | null;
  icon: string | null;
  monthlyEquivalent: number;
}

export interface SubscriptionsDTO {
  subscriptions: SubscriptionDTO[];
  totalMonthly: number;
  totalAnnual: number;
  byCadence: { cadence: string; count: number; monthly: number }[];
}

export interface GoalDTO {
  id: number;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
  monthlyContribution: number | null;
  color: string | null;
  icon: string | null;
  status: string;
  pct: number;
  monthsToGoal: number | null;
  projectedDate: string | null;
  onTrack: boolean | null;
}

export interface BudgetDTO {
  id: number;
  categoryId: number;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string | null;
  period: string;
  amount: number;
  spent: number;
  pct: number;
  remaining: number;
  bucket: string | null;
}

export interface BudgetsDTO {
  budgets: BudgetDTO[];
  totalBudget: number;
  totalSpent: number;
  buckets: BucketDTO;
}

export interface CategoryDTO {
  id: number;
  name: string;
  slug: string;
  color: string;
  icon: string | null;
  bucket: string | null;
  isIncome: boolean;
}

export interface HoldingDTO {
  ticker: string;
  value: number; // cents
  cost: number; // cents
  gain: number; // cents
  gainPct: number;
  weight: number; // % of portfolio
}

export interface InvestmentsDTO {
  available: boolean;
  asOf: string | null;
  source: string;
  // Reporting currency the snapshot values are expressed in (stock-tracker now
  // FX-normalizes holdings into a base currency). null = legacy pre-FX rows.
  baseCurrency: string | null;
  // True when those values are in Aurora's NZD base (null/legacy or "NZD"), so
  // they can be merged into NZD net worth. False = a foreign reporting currency
  // Aurora can't convert — shown on the Investments page but kept out of net worth.
  inBaseCurrency: boolean;
  totalValue: number; // cents
  totalCost: number;
  totalGain: number;
  totalGainPct: number;
  dayChange: number; // cents, since previous snapshot
  dayChangePct: number;
  holdingCount: number;
  holdings: HoldingDTO[];
  history: { date: string; value: number; cost: number }[]; // cents
  bestMover: HoldingDTO | null;
  worstMover: HoldingDTO | null;
}
