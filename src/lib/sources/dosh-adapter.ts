/**
 * Dosh CSV adapter. Dosh (dosh.nz) is a NZ digital wallet — accounts are NZD.
 * Wallet exports vary, so columns are matched by HEADER NAME (like the ANZ
 * adapter): a single signed `Amount`, or split Money In / Money Out columns.
 * If only an unsigned amount + a direction column (Type / In-Out / Sent-Received)
 * is present, the direction word decides the sign.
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

/** Words in a Type/direction column that mean money LEFT the account. */
const OUT_WORDS = /\b(out|debit|payment|paid|sent|withdraw|withdrawal|purchase|spend|transfer out|fee)\b/i;
/** Words that mean money CAME IN. */
const IN_WORDS = /\b(in|credit|received|deposit|top[\s-]?up|topup|refund|interest|transfer in)\b/i;

function parse(csvText: string): NormalizedTransaction[] {
  const rows = parseCsv(csvText);
  if (!rows.length) return [];
  const headers = Object.keys(rows[0]);

  const hDate = findHeader(headers, [
    /^transaction date$/i,
    /^created( at)?$/i,
    /^date$/i,
    /date\/?time/i,
    /date/i,
  ]);
  const hPost = findHeader(headers, [/^completed( date)?$/i, /^processed date$/i, /^post(ed)? date$/i]);
  const hAmount = findHeader(headers, [/^amount$/i, /amount/i, /^value$/i]);
  const hIn = findHeader(headers, [/money in/i, /paid in/i, /^in$/i, /^credit$/i, /^received$/i, /deposit/i]);
  const hOut = findHeader(headers, [/money out/i, /paid out/i, /^out$/i, /^debit$/i, /^sent$/i, /withdraw/i]);
  const hBalance = findHeader(headers, [/balance/i]);
  const hType = findHeader(headers, [/^type$/i, /tran(saction)? type/i, /direction/i]);
  const hRef = findHeader(headers, [/^reference$/i, /^ref$/i]);
  const hDesc = findHeader(headers, [
    /description/i,
    /^merchant$/i,
    /^name$/i,
    /^payee$/i,
    /details/i,
    /to\s*\/?\s*from/i,
    /narrative/i,
  ]);

  const out: NormalizedTransaction[] = [];
  for (const row of rows) {
    const date = hDate ? parseDate(row[hDate]) : null;
    if (!date) continue;

    const typeStr = hType ? (row[hType] || "").trim() : "";

    let amount: number | null = null;
    // 1) Split Money In / Money Out columns.
    const inCents = hIn && hIn !== hAmount ? parseAmountToCents(row[hIn]) : null;
    const outCents = hOut && hOut !== hAmount ? parseAmountToCents(row[hOut]) : null;
    if (inCents != null || outCents != null) {
      amount = Math.abs(inCents ?? 0) - Math.abs(outCents ?? 0);
    } else if (hAmount && row[hAmount]?.trim()) {
      // 2) Single Amount column. If it's already signed, trust it; if it's
      //    unsigned and a direction column says "out", flip it negative.
      const raw = row[hAmount].trim();
      amount = parseAmountToCents(raw);
      const explicitlySigned = /^[-(]/.test(raw) || /\b(dr|cr)\b/i.test(raw);
      if (amount != null && amount > 0 && !explicitlySigned && typeStr) {
        if (OUT_WORDS.test(typeStr) && !IN_WORDS.test(typeStr)) amount = -amount;
      }
    }
    if (amount == null || amount === 0) continue;

    const rawDescription = firstNonEmpty(
      hDesc ? row[hDesc] : "",
      hRef ? row[hRef] : "",
      typeStr,
    );
    const { merchant, description } = extractMerchant(rawDescription || "Dosh transaction");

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
      tranType: typeStr || null,
      bankReference: hRef ? row[hRef]?.trim() || null : null,
    });
  }
  return out;
}

export const doshAdapter: SourceAdapter = {
  source: "dosh_csv",
  kind: "file",
  label: "Dosh (CSV)",
  async fetchTransactions(input: AdapterInput) {
    if (input.kind !== "file") throw new Error("Dosh adapter expects a CSV file");
    return parse(input.csvText);
  },
};
