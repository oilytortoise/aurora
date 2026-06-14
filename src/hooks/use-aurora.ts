"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import type {
  AccountDTO,
  BudgetsDTO,
  CashflowDTO,
  CategoryDTO,
  DashboardDTO,
  GoalDTO,
  InvestmentsDTO,
  NetWorthDTO,
  SpendingDTO,
  SubscriptionsDTO,
  TransactionPageDTO,
} from "@/lib/finance/dto";

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return res.json();
}

async function send<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(txt || `${url} → ${res.status}`);
  }
  return res.json();
}

// --------------------------------------------------------------- queries
export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: () => getJSON<DashboardDTO>("/api/dashboard"),
  });
}
export function useSpending(months = 12) {
  return useQuery({
    queryKey: ["spending", months],
    queryFn: () => getJSON<SpendingDTO>(`/api/spending?months=${months}`),
  });
}
export function useCashflow() {
  return useQuery({
    queryKey: ["cashflow"],
    queryFn: () => getJSON<CashflowDTO>("/api/cashflow"),
  });
}
export function useNetWorth() {
  return useQuery({
    queryKey: ["networth"],
    queryFn: () => getJSON<NetWorthDTO>("/api/networth"),
  });
}
export function useInvestments() {
  return useQuery({
    queryKey: ["investments"],
    queryFn: () => getJSON<InvestmentsDTO>("/api/investments"),
  });
}
export function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: () => getJSON<AccountDTO[]>("/api/accounts"),
  });
}
export function useSubscriptions() {
  return useQuery({
    queryKey: ["subscriptions"],
    queryFn: () => getJSON<SubscriptionsDTO>("/api/subscriptions"),
  });
}
export function useGoals() {
  return useQuery({
    queryKey: ["goals"],
    queryFn: () => getJSON<GoalDTO[]>("/api/goals"),
  });
}
export function useBudgets() {
  return useQuery({
    queryKey: ["budgets"],
    queryFn: () => getJSON<BudgetsDTO>("/api/budgets"),
  });
}
export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => getJSON<CategoryDTO[]>("/api/categories"),
    staleTime: 5 * 60_000,
  });
}
export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: () =>
      getJSON<{ authConfigured: boolean; settings: Record<string, string> }>(
        "/api/settings",
      ),
  });
}

export interface TxnQuery {
  accountId?: number;
  categoryId?: number;
  search?: string;
  type?: string;
  flag?: string;
  page?: number;
  pageSize?: number;
}
export function useTransactions(q: TxnQuery) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v) params.set(k, String(v));
  return useQuery({
    queryKey: ["transactions", q],
    queryFn: () => getJSON<TransactionPageDTO>(`/api/transactions?${params}`),
  });
}

// --------------------------------------------------------------- mutations
function invalidateAll(qc: QueryClient) {
  for (const k of [
    "dashboard",
    "spending",
    "cashflow",
    "networth",
    "accounts",
    "transactions",
    "subscriptions",
    "goals",
    "budgets",
  ]) {
    qc.invalidateQueries({ queryKey: [k] });
  }
}

export interface ImportPreview {
  source: string;
  parsedCount: number;
  newCount: number;
  duplicateCount: number;
  dateFrom?: string;
  dateTo?: string;
  totalIn?: number;
  totalOut?: number;
  sample: { date: string; amount: number; description: string; merchant?: string | null }[];
  error?: string;
}

export function useImportPreview() {
  return useMutation({
    mutationFn: (v: { source: string; accountId: number; csvText: string }) =>
      send<ImportPreview>("/api/import", "POST", v),
  });
}

export function useImportCommit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      source: string;
      accountId: number;
      csvText: string;
      fileName?: string;
    }) => send("/api/import/commit", "POST", v),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRevertImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (batchId: number) => send(`/api/import/${batchId}`, "DELETE"),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRecategorize() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; categoryId: number; applyToMerchant?: boolean }) =>
      send(`/api/transactions/${v.id}`, "PATCH", {
        categoryId: v.categoryId,
        applyToMerchant: v.applyToMerchant,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["spending"] });
      qc.invalidateQueries({ queryKey: ["budgets"] });
      // moving a txn in/out of the Transfers category changes cashflow totals
      qc.invalidateQueries({ queryKey: ["cashflow"] });
    },
  });
}

export function useUpdateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; status: string }) =>
      send(`/api/subscriptions/${v.id}`, "PATCH", { status: v.status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useSaveGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id?: number } & Record<string, unknown>) =>
      v.id
        ? send(`/api/goals/${v.id}`, "PATCH", v)
        : send("/api/goals", "POST", v),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => send(`/api/goals/${id}`, "DELETE"),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });
}

export function useUpsertBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { categoryId: number; amount: number }) =>
      send("/api/budgets", "POST", v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useSaveAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id?: number } & Record<string, unknown>) =>
      v.id ? send(`/api/accounts/${v.id}`, "PATCH", v) : send("/api/accounts", "POST", v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["accounts"] });
      qc.invalidateQueries({ queryKey: ["networth"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => send(`/api/accounts/${id}`, "DELETE"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["accounts"] });
      qc.invalidateQueries({ queryKey: ["networth"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

export function useRecompute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => send("/api/recompute", "POST"),
    onSuccess: () => invalidateAll(qc),
  });
}
