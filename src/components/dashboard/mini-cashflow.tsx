"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyPointDTO } from "@/lib/finance/dto";
import { HoloTooltip } from "@/components/charts/holo-tooltip";
import { formatCompact, formatMonth } from "@/lib/utils";

export function MiniCashflow({ data, height = 200 }: { data: MonthlyPointDTO[]; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 4 }} barGap={2}>
          <defs>
            <linearGradient id="inc-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#34d399" stopOpacity={0.4} />
            </linearGradient>
            <linearGradient id="exp-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ec4899" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#ec4899" stopOpacity={0.35} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 6" />
          <XAxis
            dataKey="month"
            tickFormatter={formatMonth}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10 }}
            minTickGap={18}
          />
          <YAxis
            tickFormatter={(v) => formatCompact(v as number)}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10 }}
            width={42}
          />
          <Tooltip
            cursor={{ fill: "rgba(167,139,250,0.06)" }}
            content={<HoloTooltip labelFormatter={formatMonth} />}
          />
          <Bar dataKey="income" name="Income" fill="url(#inc-grad)" radius={[3, 3, 0, 0]} maxBarSize={16} />
          <Bar dataKey="expense" name="Spending" fill="url(#exp-grad)" radius={[3, 3, 0, 0]} maxBarSize={16} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
