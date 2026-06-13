"use client";

import { TrendingDown, TrendingUp } from "lucide-react";
import { useSpending } from "@/hooks/use-aurora";
import { PageLoader } from "@/components/holo/loading";
import { GlassCard, CardHeading } from "@/components/holo/glass-card";
import { CategoryDonut } from "@/components/charts/category-donut";
import { CategoryStackedArea } from "@/components/charts/category-stacked-area";
import { SpendHeatmap } from "@/components/charts/spend-heatmap";
import { CategoryIcon } from "@/components/holo/icon";
import { cn, formatCurrency } from "@/lib/utils";

export default function SpendingPage() {
  const { data, isLoading, error } = useSpending(12);
  if (isLoading) return <PageLoader />;
  if (error || !data) return <p className="text-sm text-aurora-red">Failed to load spending.</p>;

  const change = data.total - data.prevTotal;
  const changePct = data.prevTotal ? (change / data.prevTotal) * 100 : 0;
  const maxMerchant = Math.max(1, ...data.topMerchants.map((m) => m.amount));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        {/* donut */}
        <GlassCard sheen className="p-5">
          <CardHeading title="This month" subtitle="Spending by category" />
          <CategoryDonut
            data={data.categories.slice(0, 9).map((c) => ({ name: c.name, color: c.color, amount: c.amount }))}
            centerValue={formatCurrency(data.total, { whole: true })}
            centerLabel="spent"
            height={230}
          />
          <div className="mt-1 flex items-center justify-center gap-1.5 text-xs">
            {change <= 0 ? (
              <TrendingDown className="size-3.5 text-aurora-emerald" />
            ) : (
              <TrendingUp className="size-3.5 text-aurora-red" />
            )}
            <span className={cn(change <= 0 ? "text-aurora-emerald" : "text-aurora-red")}>
              {formatCurrency(Math.abs(change), { whole: true })} ({changePct > 0 ? "+" : ""}
              {changePct.toFixed(0)}%)
            </span>
            <span className="text-muted-foreground">vs last month</span>
          </div>
        </GlassCard>

        {/* category list */}
        <GlassCard className="p-5 lg:col-span-2">
          <CardHeading title="Breakdown" subtitle="Where your money went this month" />
          <div className="mt-4 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
            {data.categories.slice(0, 12).map((c) => (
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
                      style={{ width: `${c.pct}%`, background: c.color, boxShadow: `0 0 8px ${c.color}99` }}
                    />
                  </div>
                </div>
                <span className="w-9 shrink-0 text-right font-mono text-xs text-muted-foreground">
                  {c.pct.toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* trend */}
      <GlassCard className="p-5">
        <CardHeading title="Category trends" subtitle="Monthly spending composition · 12 months" />
        <div className="mt-3">
          <CategoryStackedArea data={data.monthlyByCategory} keys={data.categoryKeys} />
        </div>
      </GlassCard>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* heatmap */}
        <GlassCard className="p-5 lg:col-span-2">
          <CardHeading title="Daily spend" subtitle="Last 20 weeks · brighter = more spent" />
          <div className="mt-4">
            <SpendHeatmap data={data.heatmap} />
          </div>
        </GlassCard>

        {/* top merchants */}
        <GlassCard className="p-5">
          <CardHeading title="Top merchants" subtitle="Last 90 days" />
          <div className="mt-4 space-y-2.5">
            {data.topMerchants.slice(0, 8).map((m) => (
              <div key={m.merchant} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="truncate text-foreground/90">{m.merchant}</span>
                    <span className="ml-2 font-mono text-foreground">
                      {formatCurrency(m.amount, { whole: true })}
                    </span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className="h-full rounded-full bg-aurora-cyan"
                      style={{ width: `${(m.amount / maxMerchant) * 100}%`, boxShadow: "0 0 8px #22d3ee99" }}
                    />
                  </div>
                </div>
                <span className="w-8 shrink-0 text-right text-xs text-muted-foreground">{m.count}×</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
