"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HoloTooltip } from "./holo-tooltip";
import { formatCompact, formatDate } from "@/lib/utils";

export function PortfolioChart({
  data,
  height = 280,
}: {
  data: { date: string; value: number; cost: number }[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
          <defs>
            <linearGradient id="pf-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity={0.4} />
              <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
            </linearGradient>
            <filter id="pf-glow" x="-10%" y="-40%" width="120%" height="180%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 6" />
          <XAxis
            dataKey="date"
            tickFormatter={(d) => formatDate(d as string, { month: "short", day: "numeric" })}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            minTickGap={28}
          />
          <YAxis
            tickFormatter={(v) => formatCompact(v as number)}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            width={48}
          />
          <Tooltip content={<HoloTooltip labelFormatter={(l) => formatDate(l)} />} />
          <Line
            dataKey="cost"
            name="Cost basis"
            stroke="#a78bfa"
            strokeWidth={1.5}
            strokeDasharray="5 4"
            dot={false}
          />
          <Area
            dataKey="value"
            name="Value"
            stroke="#34d399"
            strokeWidth={2.5}
            fill="url(#pf-fill)"
            filter="url(#pf-glow)"
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
