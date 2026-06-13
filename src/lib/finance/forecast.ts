/**
 * Forecasting engine — pure. Takes aggregated monthly cash-flow history and
 * produces a rolling balance forecast with a widening confidence band (a
 * random-walk fan), three scenario trajectories, runway, and goal projection.
 */

import { addMonths, mean, median, quantile, std } from "./stats";

export interface MonthlyPoint {
  month: string; // YYYY-MM
  income: number; // cents, positive
  expense: number; // cents, positive magnitude
  net: number; // income - expense
}

export interface ForecastMonth {
  month: string;
  realistic: number;
  best: number;
  worst: number;
}

export interface ScenarioPoint {
  month: string;
  optimistic: number;
  realistic: number;
  pessimistic: number;
}

export interface ForecastResult {
  startBalance: number;
  startMonth: string;
  months: ForecastMonth[];
  scenarios: ScenarioPoint[];
  avgIncome: number;
  avgExpense: number;
  avgNet: number;
  savingsRate: number; // %
  runwayMonths: number | null; // months of expenses covered by liquid balance
  monthsOfHistory: number;
  lowConfidence: boolean;
}

const MIN_HISTORY = 4;

export function buildForecast(
  liquidBalance: number,
  history: MonthlyPoint[],
  horizon = 12,
): ForecastResult {
  const sorted = [...history].sort((a, b) => a.month.localeCompare(b.month));
  const window = sorted.slice(-6); // recent 6 complete months for averages
  const dist = sorted.slice(-12); // up to 12 months for distributions

  const nets = window.map((p) => p.net);
  const incomes = window.map((p) => p.income);
  const expenses = dist.map((p) => p.expense);

  const avgIncome = mean(incomes);
  const avgExpense = mean(window.map((p) => p.expense));
  const avgNet = mean(nets);
  const sdNet = std(nets);

  const savingsRate = avgIncome > 0 ? (avgNet / avgIncome) * 100 : 0;
  const runwayMonths = avgExpense > 0 ? liquidBalance / avgExpense : null;

  const startMonth = sorted.length
    ? sorted[sorted.length - 1].month
    : new Date().toISOString().slice(0, 7);

  const months: ForecastMonth[] = [];
  for (let m = 1; m <= horizon; m++) {
    const realistic = liquidBalance + avgNet * m;
    const band = sdNet * Math.sqrt(m); // 1σ cumulative
    months.push({
      month: addMonths(startMonth, m),
      realistic: Math.round(realistic),
      best: Math.round(realistic + band),
      worst: Math.round(realistic - band),
    });
  }

  // Scenario trajectories: hold income, vary spend at p25 / median / p75.
  const optNet = avgIncome - quantile(expenses, 0.25);
  const realNet = avgIncome - median(expenses);
  const pessNet = avgIncome - quantile(expenses, 0.75);
  const scenarios: ScenarioPoint[] = [];
  for (let m = 1; m <= horizon; m++) {
    scenarios.push({
      month: addMonths(startMonth, m),
      optimistic: Math.round(liquidBalance + optNet * m),
      realistic: Math.round(liquidBalance + realNet * m),
      pessimistic: Math.round(liquidBalance + pessNet * m),
    });
  }

  return {
    startBalance: liquidBalance,
    startMonth,
    months,
    scenarios,
    avgIncome: Math.round(avgIncome),
    avgExpense: Math.round(avgExpense),
    avgNet: Math.round(avgNet),
    savingsRate: Math.round(savingsRate * 10) / 10,
    runwayMonths: runwayMonths === null ? null : Math.round(runwayMonths * 10) / 10,
    monthsOfHistory: sorted.length,
    lowConfidence: sorted.length < MIN_HISTORY,
  };
}

export interface GoalProjection {
  monthsToGoal: number | null;
  projectedDate: string | null;
  onTrack: boolean | null;
}

export function projectGoalCompletion(
  target: number,
  current: number,
  monthlyContribution: number | null | undefined,
  targetDate?: string | null,
): GoalProjection {
  if (!monthlyContribution || monthlyContribution <= 0 || current >= target) {
    return {
      monthsToGoal: current >= target ? 0 : null,
      projectedDate: null,
      onTrack: current >= target ? true : null,
    };
  }
  const months = Math.ceil((target - current) / monthlyContribution);
  const now = new Date().toISOString().slice(0, 7);
  const projectedDate = addMonths(now, months);
  let onTrack: boolean | null = null;
  if (targetDate) {
    onTrack = projectedDate <= targetDate.slice(0, 7);
  }
  return { monthsToGoal: months, projectedDate, onTrack };
}
