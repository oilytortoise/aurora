"use client";

import { formatCurrency } from "@/lib/utils";

interface TooltipItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

export function HoloTooltip({
  active,
  payload,
  label,
  valueFormatter = (n: number) => formatCurrency(n, { whole: true }),
  labelFormatter,
  hideZero = true,
}: {
  active?: boolean;
  payload?: TooltipItem[];
  label?: string | number;
  valueFormatter?: (n: number) => string;
  labelFormatter?: (l: string) => string;
  hideZero?: boolean;
}) {
  if (!active || !payload?.length) return null;
  const items = payload.filter(
    (p) => !(hideZero && typeof p.value === "number" && p.value === 0),
  );
  if (!items.length) return null;

  return (
    <div className="glass-strong min-w-[150px] rounded-xl px-3 py-2 text-xs shadow-xl">
      {label != null && (
        <div className="mb-1.5 font-medium text-foreground/90">
          {labelFormatter ? labelFormatter(String(label)) : String(label)}
        </div>
      )}
      <div className="space-y-1">
        {items.map((p, i) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: p.color, boxShadow: `0 0 8px ${p.color}` }}
              />
              {p.name}
            </span>
            <span className="font-mono font-medium text-foreground">
              {typeof p.value === "number" ? valueFormatter(p.value) : p.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
