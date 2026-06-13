"use client";

import { useState } from "react";
import { Search, Repeat, TriangleAlert, ArrowLeftRight, ChevronLeft, ChevronRight, Check } from "lucide-react";
import {
  useAccounts,
  useCategories,
  useRecategorize,
  useTransactions,
} from "@/hooks/use-aurora";
import type { TransactionDTO } from "@/lib/finance/dto";
import { PageLoader } from "@/components/holo/loading";
import { GlassCard } from "@/components/holo/glass-card";
import { CategoryIcon } from "@/components/holo/icon";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

export default function TransactionsPage() {
  const [search, setSearch] = useState("");
  const [accountId, setAccountId] = useState<string>("all");
  const [type, setType] = useState<string>("all");
  const [flag, setFlag] = useState<string>("all");
  const [page, setPage] = useState(1);

  const { data: accounts } = useAccounts();
  const { data, isLoading } = useTransactions({
    search: search || undefined,
    accountId: accountId !== "all" ? Number(accountId) : undefined,
    type: type !== "all" ? type : undefined,
    flag: flag !== "all" ? flag : undefined,
    page,
    pageSize: 40,
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-4">
      {/* filters */}
      <GlassCard className="flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[180px] flex-1">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search transactions…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="border-white/10 bg-white/[0.03] pl-8"
          />
        </div>
        <FilterSelect value={accountId} onChange={(v) => { setAccountId(v); setPage(1); }} placeholder="Account" width="w-[150px]"
          options={[{ value: "all", label: "All accounts" }, ...(accounts ?? []).map((a) => ({ value: String(a.id), label: a.name }))]}
        />
        <FilterSelect value={type} onChange={(v) => { setType(v); setPage(1); }} placeholder="Type" width="w-[130px]"
          options={[
            { value: "all", label: "All types" },
            { value: "income", label: "Income" },
            { value: "expense", label: "Expense" },
            { value: "transfer", label: "Transfers" },
          ]}
        />
        <FilterSelect value={flag} onChange={(v) => { setFlag(v); setPage(1); }} placeholder="Flag" width="w-[140px]"
          options={[
            { value: "all", label: "All" },
            { value: "recurring", label: "Recurring" },
            { value: "anomaly", label: "Anomalies" },
          ]}
        />
      </GlassCard>

      <GlassCard className="overflow-hidden">
        {isLoading || !data ? (
          <PageLoader label="Loading ledger…" />
        ) : (
          <>
            <div className="divide-y divide-white/5">
              {data.rows.map((t) => (
                <TxnRow key={t.id} txn={t} />
              ))}
              {data.rows.length === 0 && (
                <div className="py-16 text-center text-sm text-muted-foreground">
                  No transactions match your filters.
                </div>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-white/5 px-4 py-3 text-xs text-muted-foreground">
              <span>
                {(data.page - 1) * data.pageSize + 1}–
                {Math.min(data.page * data.pageSize, data.total)} of {data.total.toLocaleString()}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="font-mono">
                  {page} / {totalPages}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </GlassCard>
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  options,
  placeholder,
  width,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
  width: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("border-white/10 bg-white/[0.03]", width)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function TxnRow({ txn }: { txn: TransactionDTO }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.02]">
      <div className="w-16 shrink-0 text-xs text-muted-foreground">
        {formatDate(txn.date, { day: "2-digit", month: "short" })}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm text-foreground/90">{txn.merchant || txn.description}</span>
          {txn.isRecurring && <Repeat className="size-3 shrink-0 text-aurora-violet" />}
          {txn.isAnomaly && <TriangleAlert className="size-3 shrink-0 text-aurora-pink" />}
          {txn.isTransfer && <ArrowLeftRight className="size-3 shrink-0 text-muted-foreground" />}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span
            className="inline-block size-1.5 rounded-full"
            style={{ background: txn.accountColor ?? "#a78bfa" }}
          />
          {txn.accountName}
        </div>
      </div>
      <CategoryCell txn={txn} />
      <div
        className={cn(
          "w-24 shrink-0 text-right font-mono text-sm",
          txn.isTransfer
            ? "text-muted-foreground"
            : txn.amount < 0
              ? "text-foreground"
              : "text-aurora-emerald",
        )}
      >
        {formatCurrency(txn.amount, { signed: true })}
      </div>
    </div>
  );
}

function CategoryCell({ txn }: { txn: TransactionDTO }) {
  const { data: categories } = useCategories();
  const recat = useRecategorize();
  const [open, setOpen] = useState(false);
  const [applyAll, setApplyAll] = useState(true);
  const color = txn.categoryColor ?? "#6b7280";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="hidden w-[150px] shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-left text-xs transition-colors hover:bg-white/[0.05] sm:flex"
          style={{ color }}
        >
          <CategoryIcon name={txn.categoryIcon} className="size-3.5 shrink-0" />
          <span className="truncate">{txn.categoryName ?? "Uncategorized"}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="glass-strong w-56 border-white/10 p-2" align="end">
        <div className="max-h-64 overflow-y-auto">
          {categories?.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                recat.mutate({ id: txn.id, categoryId: c.id, applyToMerchant: applyAll });
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-white/[0.05]"
            >
              <span style={{ color: c.color }}>
                <CategoryIcon name={c.icon} className="size-3.5" />
              </span>
              <span className="flex-1 truncate text-foreground/90">{c.name}</span>
              {txn.categoryId === c.id && <Check className="size-3.5 text-aurora-cyan" />}
            </button>
          ))}
        </div>
        {txn.merchant && (
          <label className="mt-1 flex cursor-pointer items-center gap-2 border-t border-white/5 px-2 pt-2 text-[11px] text-muted-foreground">
            <input
              type="checkbox"
              checked={applyAll}
              onChange={(e) => setApplyAll(e.target.checked)}
              className="accent-aurora-cyan"
            />
            Apply to all “{txn.merchant}”
          </label>
        )}
      </PopoverContent>
    </Popover>
  );
}
