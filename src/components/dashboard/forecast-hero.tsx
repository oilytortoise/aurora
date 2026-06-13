"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ForecastPointDTO } from "@/lib/finance/dto";
import { HoloTooltip } from "@/components/charts/holo-tooltip";
import { formatCompact, formatMonth } from "@/lib/utils";

export function ForecastHero({ data }: { data: ForecastPointDTO[] }) {
  // boundary = last point that has an actual value
  let boundary = "";
  for (const p of data) if (p.actual != null) boundary = p.month;

  const rows = data.map((p) => {
    const isActual = p.actual != null;
    const worst = p.worst ?? p.actual ?? null;
    const best = p.best ?? p.actual ?? null;
    return {
      month: p.month,
      actual: p.actual ?? null,
      realistic: p.realistic ?? null,
      worst,
      bandSize: best != null && worst != null ? Math.max(0, best - worst) : 0,
      isActual,
    };
  });

  return (
    <div className="h-[300px] w-full sm:h-[340px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
          <defs>
            <linearGradient id="hero-band" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.05} />
            </linearGradient>
            <linearGradient id="hero-actual" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
            </linearGradient>
            <filter id="hero-glow" x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <CartesianGrid vertical={false} strokeDasharray="3 6" />
          <XAxis
            dataKey="month"
            tickFormatter={formatMonth}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={(v) => formatCompact(v as number)}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            width={48}
          />
          <Tooltip
            content={<HoloTooltip labelFormatter={formatMonth} />}
            cursor={{ stroke: "rgba(167,139,250,0.3)", strokeDasharray: "4 4" }}
          />

          {/* confidence band (worst..best) via stacked transparent base + band */}
          <Area
            dataKey="worst"
            stackId="band"
            stroke="none"
            fill="transparent"
            isAnimationActive={false}
            activeDot={false}
            legendType="none"
            name="_"
          />
          <Area
            dataKey="bandSize"
            stackId="band"
            stroke="none"
            fill="url(#hero-band)"
            isAnimationActive={false}
            activeDot={false}
            name="Range"
          />

          {/* actual history */}
          <Area
            dataKey="actual"
            stroke="#22d3ee"
            strokeWidth={2.5}
            fill="url(#hero-actual)"
            connectNulls
            filter="url(#hero-glow)"
            dot={false}
            name="Net worth"
          />
          {/* projected path */}
          <Line
            dataKey="realistic"
            stroke="#a78bfa"
            strokeWidth={2.5}
            strokeDasharray="6 5"
            dot={false}
            connectNulls
            filter="url(#hero-glow)"
            name="Projected"
          />

          {boundary && (
            <ReferenceLine
              x={boundary}
              stroke="rgba(255,255,255,0.18)"
              strokeDasharray="3 4"
              label={{ value: "now", position: "insideTopRight", fill: "#8b90b5", fontSize: 10 }}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
