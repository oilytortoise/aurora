/** Shared CSV / number / date parsing helpers for source adapters. */

import Papa from "papaparse";

export type Row = Record<string, string>;

export function parseCsv(text: string): Row[] {
  const result = Papa.parse<Row>(text.trim(), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  return (result.data || []).filter((r) => Object.keys(r).length > 0);
}

/** Find the first present header whose name matches any of the candidates. */
export function findHeader(headers: string[], candidates: RegExp[]): string | null {
  for (const c of candidates) {
    const hit = headers.find((h) => c.test(h));
    if (hit) return hit;
  }
  return null;
}

/** Parse a money string to signed integer cents. Handles $, commas, (x)=neg, CR/DR. */
export function parseAmountToCents(raw: string | undefined | null): number | null {
  if (raw == null) return null;
  let s = String(raw).trim();
  if (!s) return null;
  let sign = 1;
  if (/^\(.*\)$/.test(s)) {
    sign = -1;
    s = s.slice(1, -1);
  }
  if (/\bdr\b/i.test(s)) sign = -1;
  if (/\bcr\b/i.test(s)) sign = 1;
  s = s.replace(/[$,\s]/g, "").replace(/dr|cr/gi, "");
  if (s.startsWith("-")) {
    sign *= -1;
    s = s.slice(1);
  }
  const num = parseFloat(s);
  if (!Number.isFinite(num)) return null;
  return Math.round(num * 100) * sign;
}

/** Normalize a date string to YYYY-MM-DD. NZ is day-first for numeric dates. */
export function parseDate(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const s = String(raw).trim();
  // ISO / yyyy-first (optionally with time)
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) {
    const [, y, m, d] = iso;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  // day-first: dd/MM/yyyy or dd-MM-yyyy or dd.MM.yyyy
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (dmy) {
    let [, d, m, y] = dmy;
    if (y.length === 2) y = "20" + y;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  // "12 Jun 2026"
  const txt = new Date(s);
  if (!Number.isNaN(txt.getTime())) return txt.toISOString().slice(0, 10);
  return null;
}

export function firstNonEmpty(...vals: (string | undefined | null)[]): string {
  for (const v of vals) if (v && v.trim()) return v.trim();
  return "";
}
