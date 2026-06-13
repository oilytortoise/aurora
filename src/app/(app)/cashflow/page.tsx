"use client";

import { useCashflow } from "@/hooks/use-aurora";
import { PageLoader } from "@/components/holo/loading";
import { GlassCard, CardHeading } from "@/components/holo/glass-card";
import { ScenarioForecast } from "@/components/charts/scenario-forecast";
import { RunwayGauge } from "@/components/charts/runway-gauge";
import { IncomeSankey } from "@/components/charts/income-sankey";
import { MiniCashflow } from "@/components/dashboard/mini-cashflow";
import { NeonStat } from "@/components/holo/neon-stat";
import { formatCurrency, formatPercent } from "@/lib/utils";

export default function CashflowPage() {
  const { data, isLoading, error } = useCashflow();
  if (isLoading) return <PageLoader />;
  if (error || !data) return <p className="text-sm text-aurora-red">Failed to load cash flow.</p>;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label="Avg income" value={formatCurrency(data.avgIncome, { whole: true })} tone="emerald" />
        <Stat label="Avg spending" value={formatCurrency(data.avgExpense, { whole: true })} tone="pink" />
        <Stat
          label="Avg net / month"
          value={formatCurrency(data.avgNet, { signed: true, whole: true })}
          tone={data.avgNet >= 0 ? "cyan" : "pink"}
        />
        <Stat label="Savings rate" value={formatPercent(data.savingsRate, 1)} tone="violet" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <GlassCard sheen className="p-5 lg:col-span-2">
          <CardHeading
            title="Scenario forecast"
            subtitle="12-month projected balance · best / realistic / worst"
          />
          <div className="mt-3">
            <ScenarioForecast data={data.scenarios} />
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <Legend color="#34d399" label="Best case" dashed />
            <Legend color="#22d3ee" label="Realistic" />
            <Legend color="#ec4899" label="Worst case" dashed />
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <CardHeading title="Runway" subtitle="Months of expenses in reserve" />
          <div className="mt-4">
            <RunwayGauge months={data.runwayMonths} />
          </div>
        </GlassCard>
      </div>

      <GlassCard className="p-5">
        <CardHeading title="Money flow" subtitle="Where your income goes · last 30 days" />
        <div className="mt-4">
          <IncomeSankey data={data.sankey} />
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <CardHeading title="Income vs spending" subtitle="12 months" />
        <div className="mt-3">
          <MiniCashflow data={data.monthly} height={240} />
        </div>
      </GlassCard>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "cyan" | "violet" | "pink" | "emerald";
}) {
  return (
    <GlassCard className="p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <NeonStat tone={tone} className="mt-2 block text-xl">
        {value}
      </NeonStat>
    </GlassCard>
  );
}

function Legend({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className={dashed ? "inline-block h-0 w-4 border-t-2 border-dashed" : "inline-block h-0.5 w-4 rounded-full"}
        style={dashed ? { borderColor: color } : { background: color, boxShadow: `0 0 6px ${color}` }}
      />
      {label}
    </span>
  );
}
