"use client";

import { Ban, RotateCcw, CalendarClock } from "lucide-react";
import { useSubscriptions, useUpdateSubscription } from "@/hooks/use-aurora";
import { PageLoader } from "@/components/holo/loading";
import { GlassCard, CardHeading } from "@/components/holo/glass-card";
import { NeonStat } from "@/components/holo/neon-stat";
import { CategoryIcon } from "@/components/holo/icon";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency, relativeDays } from "@/lib/utils";

export default function SubscriptionsPage() {
  const { data, isLoading } = useSubscriptions();
  const update = useUpdateSubscription();
  if (isLoading || !data) return <PageLoader />;

  const maxMonthly = Math.max(1, ...data.byCadence.map((c) => c.monthly));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <GlassCard sheen className="p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Recurring spend
          </div>
          <NeonStat tone="violet" className="mt-2 block text-3xl">
            {formatCurrency(data.totalMonthly, { whole: true })}
          </NeonStat>
          <div className="mt-1 text-sm text-muted-foreground">
            per month · {formatCurrency(data.totalAnnual, { whole: true })}/yr
          </div>
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-2">
          <CardHeading title="By cadence" subtitle="Monthly-equivalent spend" />
          <div className="mt-4 space-y-2.5">
            {data.byCadence
              .sort((a, b) => b.monthly - a.monthly)
              .map((c) => (
                <div key={c.cadence} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-sm capitalize text-foreground/80">{c.cadence}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className="h-full rounded-full bg-aurora-violet"
                      style={{ width: `${(c.monthly / maxMonthly) * 100}%`, boxShadow: "0 0 8px #a78bfa99" }}
                    />
                  </div>
                  <span className="w-20 shrink-0 text-right font-mono text-sm text-foreground">
                    {formatCurrency(c.monthly, { whole: true })}
                  </span>
                  <span className="w-7 shrink-0 text-right text-xs text-muted-foreground">{c.count}</span>
                </div>
              ))}
          </div>
        </GlassCard>
      </div>

      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          <CalendarClock className="size-3.5 text-aurora-violet" /> {data.subscriptions.length} detected
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.subscriptions.map((s) => {
            const color = s.categoryColor ?? "#a78bfa";
            const cancelled = s.status === "cancelled";
            return (
              <GlassCard
                key={s.id}
                className={cn("relative overflow-hidden p-4", cancelled && "opacity-50")}
              >
                <div
                  className="pointer-events-none absolute -right-6 -top-8 size-20 rounded-full opacity-20 blur-2xl"
                  style={{ background: color }}
                />
                <div className="flex items-start justify-between">
                  <span
                    className="grid size-10 place-items-center rounded-lg"
                    style={{ background: `${color}1f`, color }}
                  >
                    <CategoryIcon name={s.icon} className="size-5" />
                  </span>
                  <ConfidenceDots value={s.confidence} />
                </div>
                <div className="mt-3 truncate font-medium text-foreground">{s.merchant}</div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="font-mono text-lg font-semibold text-foreground">
                    {formatCurrency(s.amount, { whole: true })}
                  </span>
                  <span className="text-xs capitalize text-muted-foreground">{s.cadence}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{formatCurrency(s.monthlyEquivalent, { whole: true })}/mo</span>
                  {s.nextExpected && !cancelled && (
                    <span className="text-aurora-violet">next {relativeDays(s.nextExpected)}</span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3 h-7 w-full gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  disabled={update.isPending}
                  onClick={() =>
                    update.mutate({ id: s.id, status: cancelled ? "active" : "cancelled" })
                  }
                >
                  {cancelled ? (
                    <>
                      <RotateCcw className="size-3" /> Reactivate
                    </>
                  ) : (
                    <>
                      <Ban className="size-3" /> Mark cancelled
                    </>
                  )}
                </Button>
              </GlassCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ConfidenceDots({ value }: { value: number }) {
  const filled = Math.round(value * 3);
  return (
    <span className="flex items-center gap-0.5" title={`${Math.round(value * 100)}% confidence`}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={cn("size-1.5 rounded-full", i < filled ? "bg-aurora-cyan" : "bg-white/15")}
          style={i < filled ? { boxShadow: "0 0 6px #22d3ee" } : undefined}
        />
      ))}
    </span>
  );
}
