"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HoloTooltip } from "./holo-tooltip";
import { formatCompact, formatMonth } from "@/lib/utils";

export function CategoryStackedArea({
  data,
  keys,
  height = 300,
}: {
  data: Record<string, number | string>[];
  keys: { slug: string; name: string; color: string }[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
          <defs>
            {keys.map((k) => (
              <linearGradient key={k.slug} id={`sa-${k.slug}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={k.color} stopOpacity={0.65} />
                <stop offset="100%" stopColor={k.color} stopOpacity={0.15} />
              </linearGradient>
            ))}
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
          {keys.map((k) => (
            <Area
              key={k.slug}
              type="monotone"
              dataKey={k.slug}
              name={k.name}
              stackId="1"
              stroke={k.color}
              strokeWidth={1}
              fill={`url(#sa-${k.slug})`}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
