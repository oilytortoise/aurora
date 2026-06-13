"use client";

import { ArrowDownRight, ArrowUpRight, TrendingUp, TrendingDown, Wallet, Layers, LineChart } from "lucide-react";
import { useInvestments } from "@/hooks/use-aurora";
import type { HoldingDTO } from "@/lib/finance/dto";
import { PageLoader } from "@/components/holo/loading";
import { GlassCard, CardHeading } from "@/components/holo/glass-card";
import { NeonStat } from "@/components/holo/neon-stat";
import { CategoryDonut } from "@/components/charts/category-donut";
import { PortfolioChart } from "@/components/charts/portfolio-chart";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";

const PALETTE = [
  "#22d3ee", "#a78bfa", "#34d399", "#ec4899", "#fbbf24", "#60a5fa",
  "#f472b6", "#2dd4bf", "#c084fc", "#f59e0b", "#4ade80", "#fb7185",
];

export default function InvestmentsPage() {
  const { data, isLoading } = useInvestments();
  if (isLoading || !data) return <PageLoader />;

  if (!data.available) {
    return (
      <div className="mx-auto max-w-xl">
        <GlassCard sheen className="p-8 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-aurora-emerald/10 text-aurora-emerald">
            <LineChart className="size-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold">No portfolio data yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Aurora reads your investments from the <span className="text-foreground">stock-tracker</span> app
            (Sharesies has no public API). It looked for the database at:
          </p>
          <code className="mt-3 block break-all rounded-lg bg-white/[0.04] px-3 py-2 font-mono text-xs text-aurora-cyan">
            {data.source}
          </code>
          <p className="mt-3 text-sm text-muted-foreground">
            Run <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs">npm run snapshot</code> in
            stock-tracker to populate it, or set <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs">STOCK_TRACKER_DB</code>.
          </p>
        </GlassCard>
      </div>
    );
  }

  const gainPositive = data.totalGain >= 0;
  const dayPositive = data.dayChange >= 0;
  const colored = data.holdings.map((h, i) => ({ ...h, color: PALETTE[i % PALETTE.length] }));
  const maxVal = Math.max(1, ...data.holdings.map((h) => h.value));

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <GlassCard className="relative overflow-hidden p-4">
          <div className="pointer-events-none absolute -right-6 -top-8 size-24 rounded-full bg-aurora-emerald/20 opacity-30 blur-2xl" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Portfolio</span>
            <span className="grid size-7 place-items-center rounded-lg bg-aurora-emerald/10 text-aurora-emerald">
              <Wallet className="size-4" />
            </span>
          </div>
          <NeonStat tone="emerald" className="mt-3 block text-2xl">
            {formatCurrency(data.totalValue, { whole: true })}
          </NeonStat>
          <div className="mt-2 text-xs text-muted-foreground">cost {formatCurrency(data.totalCost, { whole: true })}</div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Total return</span>
            <span className={cn("grid size-7 place-items-center rounded-lg", gainPositive ? "bg-aurora-emerald/10 text-aurora-emerald" : "bg-aurora-red/10 text-aurora-red")}>
              {gainPositive ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
            </span>
          </div>
          <span className={cn("mt-3 block font-mono text-2xl font-medium", gainPositive ? "text-aurora-emerald" : "text-aurora-red")}>
            {formatCurrency(data.totalGain, { signed: true, whole: true })}
          </span>
          <div className={cn("mt-2 text-xs", gainPositive ? "text-aurora-emerald" : "text-aurora-red")}>
            {formatPercent(data.totalGainPct, 1)} all time
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Since update</span>
            <span className={cn("grid size-7 place-items-center rounded-lg", dayPositive ? "bg-aurora-emerald/10 text-aurora-emerald" : "bg-aurora-red/10 text-aurora-red")}>
              {dayPositive ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
            </span>
          </div>
          <span className={cn("mt-3 block font-mono text-2xl font-medium", dayPositive ? "text-aurora-emerald" : "text-aurora-red")}>
            {formatCurrency(data.dayChange, { signed: true, whole: true })}
          </span>
          <div className="mt-2 text-xs text-muted-foreground">{formatPercent(data.dayChangePct, 2)}</div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Holdings</span>
            <span className="grid size-7 place-items-center rounded-lg bg-aurora-violet/10 text-aurora-violet">
              <Layers className="size-4" />
            </span>
          </div>
          <NeonStat tone="violet" className="mt-3 block text-2xl">
            {data.holdingCount}
          </NeonStat>
          <div className="mt-2 text-xs text-muted-foreground">as of {data.asOf}</div>
        </GlassCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* value over time */}
        <GlassCard sheen className="p-5 lg:col-span-2">
          <CardHeading title="Portfolio value" subtitle="Value vs cost basis · from stock-tracker" />
          <div className="mt-3">
            <PortfolioChart data={data.history} />
          </div>
          <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded-full bg-aurora-emerald" style={{ boxShadow: "0 0 6px #34d399" }} /> Value
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0 w-4 border-t-2 border-dashed border-aurora-violet" /> Cost basis
            </span>
          </div>
        </GlassCard>

        {/* allocation */}
        <GlassCard className="p-5">
          <CardHeading title="Allocation" subtitle="By holding" />
          <CategoryDonut
            data={colored.map((h) => ({ name: h.ticker, color: h.color, amount: h.value }))}
            centerValue={formatCurrency(data.totalValue, { whole: true })}
            centerLabel="invested"
            height={230}
          />
        </GlassCard>
      </div>

      {/* movers */}
      {data.bestMover && data.worstMover && (
        <div className="grid gap-4 sm:grid-cols-2">
          <MoverCard label="Top performer" h={data.bestMover} />
          <MoverCard label="Biggest drag" h={data.worstMover} />
        </div>
      )}

      {/* holdings */}
      <GlassCard className="p-5">
        <CardHeading title="Holdings" subtitle={`${data.holdingCount} positions`} />
        <div className="mt-4 space-y-2">
          {colored.map((h) => {
            const pos = h.gain >= 0;
            return (
              <div key={h.ticker} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.02]">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: h.color, boxShadow: `0 0 8px ${h.color}` }} />
                <span className="w-20 shrink-0 font-mono text-sm font-medium text-foreground">{h.ticker}</span>
                <div className="min-w-0 flex-1">
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                    <div className="h-full rounded-full" style={{ width: `${(h.value / maxVal) * 100}%`, background: h.color, boxShadow: `0 0 8px ${h.color}99` }} />
                  </div>
                </div>
                <span className="w-12 shrink-0 text-right font-mono text-xs text-muted-foreground">{h.weight.toFixed(0)}%</span>
                <span className="w-24 shrink-0 text-right font-mono text-sm text-foreground">{formatCurrency(h.value, { whole: true })}</span>
                <span className={cn("w-28 shrink-0 text-right font-mono text-xs", pos ? "text-aurora-emerald" : "text-aurora-red")}>
                  {formatCurrency(h.gain, { signed: true, whole: true })} ({formatPercent(h.gainPct, 0)})
                </span>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}

function MoverCard({ label, h }: { label: string; h: HoldingDTO }) {
  const pos = h.gain >= 0;
  return (
    <GlassCard className="relative overflow-hidden p-4">
      <div
        className="pointer-events-none absolute -right-6 -top-8 size-20 rounded-full opacity-25 blur-2xl"
        style={{ background: pos ? "#34d399" : "#f87171" }}
      />
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 flex items-center justify-between">
        <span className="font-mono text-lg font-semibold text-foreground">{h.ticker}</span>
        <span className={cn("font-mono text-lg font-semibold", pos ? "text-aurora-emerald" : "text-aurora-red")}>
          {formatPercent(h.gainPct, 1)}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
        <span>{formatCurrency(h.value, { whole: true })}</span>
        <span className={pos ? "text-aurora-emerald" : "text-aurora-red"}>
          {formatCurrency(h.gain, { signed: true, whole: true })}
        </span>
      </div>
    </GlassCard>
  );
}
