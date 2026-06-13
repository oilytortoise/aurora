"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { HoloTooltip } from "./holo-tooltip";
import { formatCurrency } from "@/lib/utils";

export function CategoryDonut({
  data,
  centerValue,
  centerLabel,
  height = 240,
}: {
  data: { name: string; color: string; amount: number }[];
  centerValue: string;
  centerLabel: string;
  height?: number;
}) {
  return (
    <div className="relative w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="amount"
            nameKey="name"
            innerRadius="64%"
            outerRadius="94%"
            paddingAngle={2}
            stroke="none"
            startAngle={90}
            endAngle={-270}
          >
            {data.map((d, i) => (
              <Cell
                key={i}
                fill={d.color}
                style={{ filter: `drop-shadow(0 0 6px ${d.color}66)` }}
              />
            ))}
          </Pie>
          <Tooltip
            content={
              <HoloTooltip valueFormatter={(n) => formatCurrency(n, { whole: true })} />
            }
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-2xl font-semibold neon-cyan">{centerValue}</span>
        <span className="mt-1 text-[11px] uppercase tracking-wide text-muted-foreground">
          {centerLabel}
        </span>
      </div>
    </div>
  );
}
