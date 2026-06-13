"use client";

import { Wallet, TrendingUp, Flame, ShieldHalf, Activity, Repeat } from "lucide-react";
import { useDashboard } from "@/hooks/use-aurora";
import { PageLoader } from "@/components/holo/loading";
import { GlassCard, CardHeading } from "@/components/holo/glass-card";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { ForecastHero } from "@/components/dashboard/forecast-hero";
import { BucketRing } from "@/components/dashboard/bucket-ring";
import { AnomalyStrip } from "@/components/dashboard/anomaly-strip";
import { UpcomingSubs } from "@/components/dashboard/upcoming-subs";
import { MiniCashflow } from "@/components/dashboard/mini-cashflow";
import { CategoryIcon } from "@/components/holo/icon";
import { formatCurrency } from "@/lib/utils";

export default function DashboardPage() {
  const { data, isLoading, error } = useDashboard();

  if (isLoading) return <PageLoader />;
  if (error || !data)
    return <p className="text-sm text-aurora-red">Failed to load dashboard.</p>;

  const k = data.kpis;
  const maxCat = Math.max(1, ...data.topCategories.map((c) => c.amount));

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <KpiCard
          label="Net Worth"
          value={formatCurrency(k.netWorth, { whole: true })}
          tone="cyan"
          icon={Wallet}
          delta={formatCurrency(k.netWorthChange30d, { signed: true, whole: true })}
          deltaPositive={k.netWorthChange30d >= 0}
          sub="vs last month"
          spark={data.netWorthSeries.map((s) => s.balance)}
        />
        <KpiCard
          label="This Month"
          value={formatCurrency(k.monthNet, { signed: true, whole: true })}
          tone={k.monthNet >= 0 ? "emerald" : "pink"}
          icon={TrendingUp}
          sub={`${formatCurrency(k.monthIncome, { whole: true })} in · ${formatCurrency(k.monthExpense, { whole: true })} out`}
        />
        <KpiCard
          label="Monthly Burn"
          value={formatCurrency(k.burnRate, { whole: true })}
          tone="violet"
          icon={Flame}
          sub="avg spend / month"
        />
        <KpiCard
          label="Runway"
          value={k.runwayMonths != null ? `${k.runwayMonths} mo` : "∞"}
          tone="cyan"
          icon={ShieldHalf}
          sub="of expenses in reserve"
        />
      </div>

      {/* Signals */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          <Activity className="size-3.5 text-aurora-pink" /> Signals
        </div>
        <AnomalyStrip data={data.anomalies} />
      </div>

      {/* Forecast + buckets */}
      <div className="grid gap-4 lg:grid-cols-3">
        <GlassCard sheen className="p-5 lg:col-span-2">
          <CardHeading
            title="Net-worth forecast"
            subtitle={
              data.forecastMeta.lowConfidence
                ? "Building history — projection will sharpen with more data"
                : "12-month projection with confidence band"
            }
          />
          <div className="mt-3">
            <ForecastHero data={data.forecast} />
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <Legend color="#22d3ee" label="Net worth" />
            <Legend color="#a78bfa" label="Projected" dashed />
            <Legend color="#a78bfa" label="Range" faded />
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <CardHeading title="50 / 30 / 20" subtitle="Last 90 days vs targets" />
          <div className="mt-5">
            <BucketRing buckets={data.buckets} />
          </div>
        </GlassCard>
      </div>

      {/* Cash flow + upcoming */}
      <div className="grid gap-4 lg:grid-cols-3">
        <GlassCard className="p-5 lg:col-span-2">
          <CardHeading title="Cash flow" subtitle="Income vs spending · 12 months" />
          <div className="mt-3">
            <MiniCashflow data={data.monthlyCashflow} />
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <CardHeading
            title="Upcoming"
            subtitle="Recurring charges"
            icon={<Repeat className="size-4" />}
          />
          <div className="mt-3">
            <UpcomingSubs data={data.upcoming} />
          </div>
        </GlassCard>
      </div>

      {/* Top categories */}
      <GlassCard className="p-5">
        <CardHeading title="Where it's going" subtitle="Top categories this month" />
        <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {data.topCategories.map((c) => (
            <div key={c.id} className="flex items-center gap-3">
              <span
                className="grid size-8 shrink-0 place-items-center rounded-lg"
                style={{ background: `${c.color}1f`, color: c.color }}
              >
                <CategoryIcon name={c.icon} className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="truncate text-foreground/90">{c.name}</span>
                  <span className="ml-2 font-mono text-foreground">
                    {formatCurrency(c.amount, { whole: true })}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(c.amount / maxCat) * 100}%`,
                      background: c.color,
                      boxShadow: `0 0 8px ${c.color}99`,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

function Legend({
  color,
  label,
  dashed,
  faded,
}: {
  color: string;
  label: string;
  dashed?: boolean;
  faded?: boolean;
}) {
  return (
    <span className="flex items-center gap-1.5">
      {faded ? (
        <span className="inline-block h-2 w-4 rounded-sm" style={{ background: `${color}40` }} />
      ) : dashed ? (
        <span
          className="inline-block h-0 w-4 border-t-2 border-dashed"
          style={{ borderColor: color }}
        />
      ) : (
        <span
          className="inline-block h-0.5 w-4 rounded-full"
          style={{ background: color, boxShadow: `0 0 6px ${color}` }}
        />
      )}
      {label}
    </span>
  );
}
