import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Money throughout Aurora is stored as integer cents. These helpers are the
 * single place that divides by 100 for display.
 */

const nzd = new Intl.NumberFormat("en-NZ", {
  style: "currency",
  currency: "NZD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const nzdWhole = new Intl.NumberFormat("en-NZ", {
  style: "currency",
  currency: "NZD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatCurrency(
  cents: number,
  opts: { whole?: boolean; signed?: boolean; absolute?: boolean } = {},
): string {
  let value = cents / 100;
  if (opts.absolute) value = Math.abs(value);
  const fmt = opts.whole ? nzdWhole : nzd;
  const formatted = fmt.format(Math.abs(value));
  if (opts.signed) {
    const sign = value > 0 ? "+" : value < 0 ? "−" : "";
    return `${sign}${formatted}`;
  }
  return value < 0 ? `−${formatted}` : formatted;
}

/** Compact form for axis labels & big KPIs, e.g. $12.4k, $1.2M */
export function formatCompact(cents: number): string {
  const value = cents / 100;
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function formatPercent(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}

export function formatDate(iso: string, opts?: Intl.DateTimeFormatOptions): string {
  const d = new Date(iso.length <= 10 ? iso + "T00:00:00" : iso);
  return d.toLocaleDateString(
    "en-NZ",
    opts ?? { day: "numeric", month: "short", year: "numeric" },
  );
}

export function formatMonth(iso: string): string {
  const d = new Date(iso.length <= 7 ? iso + "-01T00:00:00" : iso);
  return d.toLocaleDateString("en-NZ", { month: "short", year: "2-digit" });
}

/** Relative phrasing for "next charge in 3 days" etc. */
export function relativeDays(iso: string): string {
  const target = new Date(iso + "T00:00:00").getTime();
  const now = Date.now();
  const days = Math.round((target - now) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  if (days > 0) return `in ${days}d`;
  return `${Math.abs(days)}d ago`;
}
