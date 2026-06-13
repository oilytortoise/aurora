"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HoloTooltip } from "./holo-tooltip";
import { formatCompact, formatMonth } from "@/lib/utils";

export function ScenarioForecast({
  data,
  height = 300,
}: {
  data: { month: string; optimistic: number; realistic: number; pessimistic: number }[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
          <defs>
            <filter id="sc-glow" x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="2.5" result="b" />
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
            minTickGap={20}
          />
          <YAxis
            tickFormatter={(v) => formatCompact(v as number)}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            width={48}
          />
          <Tooltip content={<HoloTooltip labelFormatter={formatMonth} />} />
          <Line
            dataKey="optimistic"
            name="Best case"
            stroke="#34d399"
            strokeWidth={1.75}
            strokeDasharray="4 4"
            dot={false}
          />
          <Line
            dataKey="realistic"
            name="Realistic"
            stroke="#22d3ee"
            strokeWidth={2.75}
            dot={false}
            filter="url(#sc-glow)"
          />
          <Line
            dataKey="pessimistic"
            name="Worst case"
            stroke="#ec4899"
            strokeWidth={1.75}
            strokeDasharray="4 4"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
