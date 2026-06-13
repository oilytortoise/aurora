/**
 * Revolut CSV adapter. Handles the modern export
 * (Type, Product, Started Date, Completed Date, Description, Amount, Fee,
 * Currency, State, Balance) — Amount is signed in the account currency. Skips
 * non-COMPLETED rows and folds Fee into the amount. Falls back to a generic
 * Date/Description/Amount/Balance layout for older exports.
 */

import { extractMerchant } from "../finance/merchant";
import type { AdapterInput, NormalizedTransaction, SourceAdapter } from "./types";
import {
  findHeader,
  firstNonEmpty,
  parseAmountToCents,
  parseCsv,
  parseDate,
} from "./parse-utils";

function parse(csvText: string): NormalizedTransaction[] {
  const rows = parseCsv(csvText);
  if (!rows.length) return [];
  const headers = Object.keys(rows[0]);

  const hType = findHeader(headers, [/^type$/i]);
  const hCompleted = findHeader(headers, [/completed date/i]);
  const hStarted = findHeader(headers, [/started date/i]);
  const hDateGeneric = findHeader(headers, [/^date$/i, /date/i]);
  const hDesc = findHeader(headers, [/description/i, /reference/i, /details/i]);
  const hAmount = findHeader(headers, [/^amount$/i, /amount/i]);
  const hFee = findHeader(headers, [/^fee$/i]);
  const hCurrency = findHeader(headers, [/^currency$/i]);
  const hState = findHeader(headers, [/^state$/i, /^status$/i]);
  const hBalance = findHeader(headers, [/balance/i]);

  const out: NormalizedTransaction[] = [];
  for (const row of rows) {
    // Skip pending / reverted / declined rows.
    if (hState) {
      const state = (row[hState] || "").trim().toUpperCase();
      if (state && state !== "COMPLETED") continue;
    }

    const date = parseDate(
      firstNonEmpty(
        hCompleted ? row[hCompleted] : "",
        hStarted ? row[hStarted] : "",
        hDateGeneric ? row[hDateGeneric] : "",
      ),
    );
    if (!date) continue;

    const amountRaw = hAmount ? parseAmountToCents(row[hAmount]) : null;
    if (amountRaw == null) continue;
    const fee = hFee ? parseAmountToCents(row[hFee]) : 0;
    const amount = amountRaw - Math.abs(fee ?? 0);
    if (amount === 0) continue;

    const currency = (hCurrency ? row[hCurrency]?.trim() : "") || "NZD";
    const rawDescription = firstNonEmpty(
      hDesc ? row[hDesc] : "",
      hType ? row[hType] : "",
      "Revolut transaction",
    );
    const { merchant, description } = extractMerchant(rawDescription);

    out.push({
      date,
      postedDate: hStarted ? parseDate(row[hStarted]) : null,
      amount,
      currency,
      baseAmount: currency === "NZD" ? amount : null,
      fxRate: null,
      description,
      rawDescription,
      merchant,
      balanceAfter: hBalance ? parseAmountToCents(row[hBalance]) : null,
      tranType: hType ? row[hType]?.trim() || null : null,
      bankReference: null,
    });
  }
  return out;
}

export const revolutAdapter: SourceAdapter = {
  source: "revolut_csv",
  kind: "file",
  label: "Revolut (CSV)",
  async fetchTransactions(input: AdapterInput) {
    if (input.kind !== "file")
      throw new Error("Revolut adapter expects a CSV file");
    return parse(input.csvText);
  },
};
