"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { CategoryIcon } from "@/components/holo/icon";
import { cn } from "@/lib/utils";

export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label className="text-xs text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

/** Dollars in the UI, cents out. */
export function MoneyInput({
  value,
  onChange,
  placeholder,
}: {
  value: number;
  onChange: (cents: number) => void;
  placeholder?: string;
}) {
  const [s, setS] = useState(value ? (value / 100).toString() : "");
  return (
    <div className="relative">
      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
      <Input
        inputMode="decimal"
        value={s}
        placeholder={placeholder ?? "0.00"}
        onChange={(e) => {
          const v = e.target.value.replace(/[^0-9.]/g, "");
          setS(v);
          const n = parseFloat(v);
          onChange(Number.isFinite(n) ? Math.round(n * 100) : 0);
        }}
        className="border-white/10 bg-white/[0.03] pl-6 font-mono"
      />
    </div>
  );
}

export const SWATCHES = [
  "#22d3ee", "#a78bfa", "#34d399", "#ec4899", "#fbbf24",
  "#60a5fa", "#2dd4bf", "#f472b6", "#c084fc", "#f87171",
];

export function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {SWATCHES.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={cn(
            "size-7 rounded-full transition-transform hover:scale-110",
            value === c && "ring-2 ring-white/70 ring-offset-2 ring-offset-background",
          )}
          style={{ background: c, boxShadow: `0 0 8px ${c}80` }}
          aria-label={c}
        />
      ))}
    </div>
  );
}

export function IconPicker({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (i: string) => void;
  options: string[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((name) => (
        <button
          key={name}
          type="button"
          onClick={() => onChange(name)}
          className={cn(
            "grid size-9 place-items-center rounded-lg border transition-colors",
            value === name
              ? "border-aurora-cyan/60 bg-aurora-cyan/10 text-aurora-cyan"
              : "border-white/10 bg-white/[0.02] text-muted-foreground hover:text-foreground",
          )}
          aria-label={name}
        >
          <CategoryIcon name={name} className="size-4" />
        </button>
      ))}
    </div>
  );
}
