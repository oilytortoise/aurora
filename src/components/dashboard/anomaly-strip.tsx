"use client";

import { ShieldCheck, TriangleAlert } from "lucide-react";
import type { AnomalyDTO } from "@/lib/finance/dto";
import { formatCurrency, formatDate } from "@/lib/utils";

export function AnomalyStrip({ data }: { data: AnomalyDTO[] }) {
  if (!data.length) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-aurora-emerald/20 bg-aurora-emerald/[0.04] px-4 py-3 text-sm text-muted-foreground">
        <ShieldCheck className="size-5 text-aurora-emerald" />
        No unusual spending detected. Everything is within your normal range.
      </div>
    );
  }
  return (
    <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {data.map((a) => (
        <div
          key={a.id}
          className="relative min-w-[200px] shrink-0 overflow-hidden rounded-xl border border-aurora-pink/25 bg-aurora-pink/[0.05] p-3"
        >
          <div className="pointer-events-none absolute -right-4 -top-6 size-16 rounded-full bg-aurora-pink/20 blur-2xl" />
          <div className="flex items-center gap-1.5 text-[11px] text-aurora-pink">
            <TriangleAlert className="size-3.5" />
            {a.deviation > 1 ? `${a.deviation}× your usual` : "Unusual"}
          </div>
          <div className="mt-1.5 truncate text-sm font-medium text-foreground">
            {a.merchant || a.description}
          </div>
          <div className="mt-1 flex items-end justify-between">
            <span className="font-mono text-lg font-semibold neon-pink">
              {formatCurrency(a.amount, { absolute: true, whole: true })}
            </span>
            <span className="text-[11px] text-muted-foreground">{formatDate(a.date, { day: "numeric", month: "short" })}</span>
          </div>
          {a.categoryName && (
            <div className="mt-1 text-[11px] text-muted-foreground">{a.categoryName}</div>
          )}
        </div>
      ))}
    </div>
  );
}
