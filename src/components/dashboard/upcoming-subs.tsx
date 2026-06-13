"use client";

import type { UpcomingSubDTO } from "@/lib/finance/dto";
import { CategoryIcon } from "@/components/holo/icon";
import { formatCurrency, relativeDays } from "@/lib/utils";

export function UpcomingSubs({ data }: { data: UpcomingSubDTO[] }) {
  if (!data.length) {
    return <p className="text-sm text-muted-foreground">No upcoming recurring charges.</p>;
  }
  return (
    <div className="space-y-1">
      {data.map((s) => {
        const color = s.categoryColor ?? "#a78bfa";
        return (
          <div
            key={s.id}
            className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/[0.03]"
          >
            <span
              className="grid size-9 shrink-0 place-items-center rounded-lg"
              style={{ background: `${color}1f`, color }}
            >
              <CategoryIcon name={s.icon} className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-foreground">{s.merchant}</div>
              <div className="text-[11px] capitalize text-muted-foreground">{s.cadence}</div>
            </div>
            <div className="text-right">
              <div className="font-mono text-sm font-medium text-foreground">
                {formatCurrency(s.amount, { whole: true })}
              </div>
              <div className="text-[11px] text-aurora-violet">
                {s.nextExpected ? relativeDays(s.nextExpected) : "—"}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
