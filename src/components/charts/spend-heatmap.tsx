"use client";

import { formatCurrency, formatDate } from "@/lib/utils";

/**
 * GitHub-style daily-spend calendar. Intensity (violet → cyan glow) scales with
 * spend; empty days are faint. Weeks are columns, days are rows.
 */
export function SpendHeatmap({ data }: { data: { date: string; amount: number }[] }) {
  if (!data.length) return null;
  const byDate = new Map(data.map((d) => [d.date, d.amount]));
  const amounts = data.map((d) => d.amount).filter((a) => a > 0);
  const max = Math.max(1, ...amounts);
  const p90 = amounts.sort((a, b) => a - b)[Math.floor(amounts.length * 0.9)] || max;

  // build a contiguous day range from first..last, aligned to week start (Mon)
  const first = new Date(data[0].date + "T00:00:00");
  const last = new Date(data[data.length - 1].date + "T00:00:00");
  const startOffset = (first.getDay() + 6) % 7; // Mon=0
  const startDate = new Date(first);
  startDate.setDate(first.getDate() - startOffset);

  const days: { date: string; amount: number; inRange: boolean }[] = [];
  for (let d = new Date(startDate); d <= last; d.setDate(d.getDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    days.push({ date: iso, amount: byDate.get(iso) ?? 0, inRange: d >= first });
  }
  // chunk into weeks of 7
  const weeks: (typeof days)[] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));

  const color = (amt: number) => {
    if (amt <= 0) return "rgba(255,255,255,0.04)";
    const t = Math.min(1, amt / p90);
    // violet (low) -> cyan (high)
    const r = Math.round(167 + (34 - 167) * t);
    const g = Math.round(139 + (211 - 139) * t);
    const b = Math.round(250 + (238 - 250) * t);
    return `rgba(${r},${g},${b},${0.25 + t * 0.6})`;
  };

  return (
    <div className="flex gap-[3px] overflow-x-auto pb-1">
      {weeks.map((week, wi) => (
        <div key={wi} className="flex flex-col gap-[3px]">
          {week.map((day, di) => (
            <div
              key={di}
              title={day.inRange ? `${formatDate(day.date)} · ${formatCurrency(day.amount, { whole: true })}` : ""}
              className="size-[13px] rounded-[3px] transition-transform hover:scale-125"
              style={{
                background: day.inRange ? color(day.amount) : "transparent",
                boxShadow: day.amount > p90 ? `0 0 6px ${color(day.amount)}` : undefined,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
