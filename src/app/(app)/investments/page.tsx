"use client";

import { ArrowDownRight, ArrowUpRight, TrendingUp, TrendingDown, Wallet, Layers, LineChart, Info, TriangleAlert } from "lucide-react";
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

type MoneyOpts = { whole?: boolean; signed?: boolean; absolute?: boolean };
type MoneyFmt = (cents: number, opts?: MoneyOpts) => string;

/**
 * stock-tracker FX-normalizes holdings into a reporting currency. When that's
 * NZD (or legacy/unset) we use Aurora's NZD formatter; for any other reporting
 * currency we format in that currency so the figures read correctly.
 */
function makeMoney(currency: string | null): MoneyFmt {
  if (!currency || currency === "NZD") return formatCurrency;
  const whole = new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 });
  const exact = new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 });
  return (cents, opts = {}) => {
    let value = cents / 100;
    if (opts.absolute) value = Math.abs(value);
    const formatted = (opts.whole ? whole : exact).format(Math.abs(value));
    if (opts.signed) {
      const sign = value > 0 ? "+" : value < 0 ? "−" : "";
      return `${sign}${formatted}`;
    }
    return value < 0 ? `−${formatted}` : formatted;
  };
}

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
  const money = makeMoney(data.baseCurrency);

  return (
    <div className="space-y-5">
      <CurrencyNotice baseCurrency={data.baseCurrency} inBaseCurrency={data.inBaseCurrency} />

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
            {money(data.totalValue, { whole: true })}
          </NeonStat>
          <div className="mt-2 text-xs text-muted-foreground">cost {money(data.totalCost, { whole: true })}</div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Total return</span>
            <span className={cn("grid size-7 place-items-center rounded-lg", gainPositive ? "bg-aurora-emerald/10 text-aurora-emerald" : "bg-aurora-red/10 text-aurora-red")}>
              {gainPositive ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
            </span>
          </div>
          <span className={cn("mt-3 block font-mono text-2xl font-medium", gainPositive ? "text-aurora-emerald" : "text-aurora-red")}>
            {money(data.totalGain, { signed: true, whole: true })}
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
            {money(data.dayChange, { signed: true, whole: true })}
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
            centerValue={money(data.totalValue, { whole: true })}
            centerLabel="invested"
            height={230}
          />
        </GlassCard>
      </div>

      {/* movers */}
      {data.bestMover && data.worstMover && (
        <div className="grid gap-4 sm:grid-cols-2">
          <MoverCard label="Top performer" h={data.bestMover} money={money} />
          <MoverCard label="Biggest drag" h={data.worstMover} money={money} />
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
                <span className="w-24 shrink-0 text-right font-mono text-sm text-foreground">{money(h.value, { whole: true })}</span>
                <span className={cn("w-28 shrink-0 text-right font-mono text-xs", pos ? "text-aurora-emerald" : "text-aurora-red")}>
                  {money(h.gain, { signed: true, whole: true })} ({formatPercent(h.gainPct, 0)})
                </span>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}

function MoverCard({ label, h, money }: { label: string; h: HoldingDTO; money: MoneyFmt }) {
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
        <span>{money(h.value, { whole: true })}</span>
        <span className={pos ? "text-aurora-emerald" : "text-aurora-red"}>
          {money(h.gain, { signed: true, whole: true })}
        </span>
      </div>
    </GlassCard>
  );
}

/**
 * Explains which reporting currency the portfolio is in:
 * - foreign (≠ NZD): a warning — figures are shown but excluded from NZD net worth;
 * - legacy (null): a hint to re-snapshot so holdings get FX-converted to NZD;
 * - NZD: a quiet confirmation that native currencies were converted at snapshot rates.
 */
function CurrencyNotice({
  baseCurrency,
  inBaseCurrency,
}: {
  baseCurrency: string | null;
  inBaseCurrency: boolean;
}) {
  if (!inBaseCurrency && baseCurrency) {
    return (
      <GlassCard className="flex items-start gap-3 border-aurora-amber/30 p-4">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-aurora-amber/10 text-aurora-amber">
          <TriangleAlert className="size-4" />
        </span>
        <div className="text-sm">
          <p className="font-medium text-foreground">Reported in {baseCurrency}, not NZD</p>
          <p className="mt-0.5 text-muted-foreground">
            stock-tracker is rolling your portfolio up in {baseCurrency}. Aurora shows it here in{" "}
            {baseCurrency} but keeps it out of your NZD net worth, since it can&apos;t convert it. Set
            stock-tracker&apos;s base currency to NZD to fold it back in.
          </p>
        </div>
      </GlassCard>
    );
  }

  const legacy = baseCurrency == null;
  return (
    <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
      <Info className="size-3.5 shrink-0 text-aurora-cyan/70" />
      {legacy ? (
        <span>
          Showing pre-currency values from stock-tracker — re-run a snapshot there to convert holdings
          into NZD at current FX rates.
        </span>
      ) : (
        <span>Holdings converted to NZD from their native currencies at snapshot-time FX rates.</span>
      )}
    </div>
  );
}
