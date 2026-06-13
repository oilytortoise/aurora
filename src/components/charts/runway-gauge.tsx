"use client";

import {
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
} from "recharts";

export function RunwayGauge({
  months,
  max = 12,
  height = 180,
}: {
  months: number | null;
  max?: number;
  height?: number;
}) {
  const value = months ?? max;
  const pct = Math.min(100, (value / max) * 100);
  const color = value < 3 ? "#f87171" : value < 6 ? "#fbbf24" : "#34d399";

  return (
    <div className="relative w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          innerRadius="72%"
          outerRadius="100%"
          startAngle={210}
          endAngle={-30}
          data={[{ value: pct }]}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
          <RadialBar
            dataKey="value"
            cornerRadius={10}
            fill={color}
            background={{ fill: "rgba(255,255,255,0.06)" }}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-3xl font-semibold" style={{ color, textShadow: `0 0 18px ${color}88` }}>
          {months != null ? months.toFixed(1) : "∞"}
        </span>
        <span className="text-xs uppercase tracking-wide text-muted-foreground">months reserve</span>
        <span className="mt-1 text-[11px] text-muted-foreground">
          {value < 3 ? "Build your buffer" : value < 6 ? "Getting there" : "Healthy runway"}
        </span>
      </div>
    </div>
  );
}
