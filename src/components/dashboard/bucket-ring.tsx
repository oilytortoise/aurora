"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import type { BucketDTO } from "@/lib/finance/dto";
import { cn, formatPercent } from "@/lib/utils";

const TARGETS = [
  { key: "needs", label: "Needs", target: 50, color: "#22d3ee" },
  { key: "wants", label: "Wants", target: 30, color: "#ec4899" },
  { key: "savings", label: "Savings", target: 20, color: "#34d399" },
] as const;

export function BucketRing({ buckets }: { buckets: BucketDTO }) {
  const base = buckets.income > 0 ? buckets.income : buckets.needs + buckets.wants + buckets.savings || 1;
  const vals: Record<string, number> = {
    needs: buckets.needs,
    wants: buckets.wants,
    savings: buckets.savings,
  };
  const data = TARGETS.map((t) => ({ name: t.label, color: t.color, value: vals[t.key] }));
  const savingsPct = (buckets.savings / base) * 100;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-2">
      <div className="relative h-[150px] w-[150px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              innerRadius="68%"
              outerRadius="98%"
              paddingAngle={3}
              stroke="none"
              startAngle={90}
              endAngle={-270}
            >
              {data.map((d, i) => (
                <Cell key={i} fill={d.color} style={{ filter: `drop-shadow(0 0 5px ${d.color}66)` }} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-xl font-semibold neon-emerald">
            {formatPercent(savingsPct)}
          </span>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">saved</span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2.5">
        {TARGETS.map((t) => {
          const pct = (vals[t.key] / base) * 100;
          const isSpend = t.key !== "savings";
          const good = isSpend ? pct <= t.target : pct >= t.target;
          return (
            <div key={t.key}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="size-2 rounded-full" style={{ background: t.color }} />
                  {t.label}
                </span>
                <span className="font-mono">
                  <span className={cn(good ? "text-aurora-emerald" : "text-aurora-amber")}>
                    {formatPercent(pct)}
                  </span>
                  <span className="text-muted-foreground"> / {t.target}%</span>
                </span>
              </div>
              <div className="relative h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, pct)}%`,
                    background: t.color,
                    boxShadow: `0 0 8px ${t.color}`,
                  }}
                />
                <div
                  className="absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-white/50"
                  style={{ left: `${t.target}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
