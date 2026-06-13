"use client";

import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { GlassCard } from "@/components/holo/glass-card";
import { NeonStat } from "@/components/holo/neon-stat";
import { Sparkline } from "@/components/holo/sparkline";
import { cn } from "@/lib/utils";

type Tone = "cyan" | "violet" | "pink" | "emerald";

const ACCENT: Record<Tone, string> = {
  cyan: "#22d3ee",
  violet: "#a78bfa",
  pink: "#ec4899",
  emerald: "#34d399",
};

export function KpiCard({
  label,
  value,
  tone = "cyan",
  icon: Icon,
  delta,
  deltaPositive,
  sub,
  spark,
}: {
  label: string;
  value: string;
  tone?: Tone;
  icon: LucideIcon;
  delta?: string;
  deltaPositive?: boolean;
  sub?: string;
  spark?: number[];
}) {
  return (
    <GlassCard className="relative overflow-hidden p-4">
      <div
        className="pointer-events-none absolute -right-6 -top-8 size-24 rounded-full opacity-20 blur-2xl"
        style={{ background: ACCENT[tone] }}
      />
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <span
          className="grid size-7 place-items-center rounded-lg"
          style={{ background: `${ACCENT[tone]}1a`, color: ACCENT[tone] }}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <NeonStat tone={tone} className="text-2xl leading-none">
          {value}
        </NeonStat>
        {spark && spark.length > 1 && (
          <Sparkline data={spark} color={ACCENT[tone]} width={72} height={28} />
        )}
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs">
        {delta && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 font-medium",
              deltaPositive ? "text-aurora-emerald" : "text-aurora-red",
            )}
          >
            {deltaPositive ? (
              <ArrowUpRight className="size-3" />
            ) : (
              <ArrowDownRight className="size-3" />
            )}
            {delta}
          </span>
        )}
        {sub && <span className="text-muted-foreground">{sub}</span>}
      </div>
    </GlassCard>
  );
}
