/**
 * ANZ NZ CSV adapter. Maps columns by HEADER NAME (ANZ exports vary by the
 * user's column selection): a single signed `Amount`, or split Debit/Credit;
 * pulls Details/Particulars/Code/Reference, Type, and Running Balance when
 * present. ANZ accounts are NZD.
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

  const hDate = findHeader(headers, [/^transaction date$/i, /^date$/i, /date/i]);
  const hPost = findHeader(headers, [/^processed date$/i, /^post(ed)? date$/i]);
  const hAmount = findHeader(headers, [/^amount$/i, /amount/i]);
  const hDebit = findHeader(headers, [/^debit/i, /withdrawal/i]);
  const hCredit = findHeader(headers, [/^credit/i, /deposit/i]);
  const hBalance = findHeader(headers, [/balance/i]);
  const hType = findHeader(headers, [/^type$/i, /tran(saction)? type/i]);
  const hRef = findHeader(headers, [/^reference$/i, /bank reference/i, /^code$/i]);
  const hDetails = findHeader(headers, [/details/i, /description/i, /^payee$/i, /narrative/i]);
  const hParticulars = findHeader(headers, [/particulars/i]);
  const hCode = findHeader(headers, [/^code$/i]);

  const out: NormalizedTransaction[] = [];
  for (const row of rows) {
    const date = hDate ? parseDate(row[hDate]) : null;
    if (!date) continue;

    let amount: number | null = null;
    if (hAmount && row[hAmount]?.trim()) {
      amount = parseAmountToCents(row[hAmount]);
    } else {
      const debit = hDebit ? parseAmountToCents(row[hDebit]) : null;
      const credit = hCredit ? parseAmountToCents(row[hCredit]) : null;
      if (debit != null || credit != null) {
        amount = (credit ? Math.abs(credit) : 0) - (debit ? Math.abs(debit) : 0);
      }
    }
    if (amount == null || amount === 0) continue;

    const rawDescription = firstNonEmpty(
      hDetails ? row[hDetails] : "",
      hParticulars ? row[hParticulars] : "",
      hRef ? row[hRef] : "",
      hCode ? row[hCode] : "",
      hType ? row[hType] : "",
    );
    const { merchant, description } = extractMerchant(rawDescription || "ANZ transaction");

    out.push({
      date,
      postedDate: hPost ? parseDate(row[hPost]) : null,
      amount,
      currency: "NZD",
      baseAmount: amount,
      fxRate: null,
      description,
      rawDescription: rawDescription || description,
      merchant,
      balanceAfter: hBalance ? parseAmountToCents(row[hBalance]) : null,
      tranType: hType ? row[hType]?.trim() || null : null,
      bankReference: hRef ? row[hRef]?.trim() || null : null,
    });
  }
  return out;
}

export const anzAdapter: SourceAdapter = {
  source: "anz_csv",
  kind: "file",
  label: "ANZ (CSV)",
  async fetchTransactions(input: AdapterInput) {
    if (input.kind !== "file") throw new Error("ANZ adapter expects a CSV file");
    return parse(input.csvText);
  },
};
