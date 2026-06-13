import { db } from "@/lib/db";
import { transactions, type Source } from "@/lib/db/schema";
import { getAdapter } from "@/lib/sources/registry";
import { txnHash } from "@/lib/sources/types";
import { inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

/** Preview an import: parse the CSV via the adapter and report new vs dupes. */
export async function POST(req: Request) {
  try {
    const { source, accountId, csvText } = (await req.json()) as {
      source: Source;
      accountId: number;
      csvText: string;
    };
    const adapter = getAdapter(source);
    const normalized = await adapter.fetchTransactions({ kind: "file", csvText });
    if (!normalized.length) {
      return Response.json({
        source,
        parsedCount: 0,
        newCount: 0,
        duplicateCount: 0,
        sample: [],
        error: "No transactions could be read from this file.",
      });
    }

    const hashes = accountId
      ? normalized.map((n) => txnHash(accountId, n))
      : [];
    const existing = new Set<string>();
    for (let i = 0; i < hashes.length; i += 400) {
      const part = hashes.slice(i, i + 400);
      const rows = await db
        .select({ hash: transactions.hash })
        .from(transactions)
        .where(inArray(transactions.hash, part));
      rows.forEach((r) => existing.add(r.hash));
    }
    const dupHashes = new Set<string>();
    let duplicateCount = 0;
    hashes.forEach((h) => {
      if (existing.has(h) || dupHashes.has(h)) duplicateCount++;
      dupHashes.add(h);
    });

    const dates = normalized.map((n) => n.date).sort();
    const totalIn = normalized.filter((n) => n.amount > 0).reduce((s, n) => s + n.amount, 0);
    const totalOut = normalized.filter((n) => n.amount < 0).reduce((s, n) => s - n.amount, 0);

    return Response.json({
      source,
      parsedCount: normalized.length,
      newCount: normalized.length - duplicateCount,
      duplicateCount,
      dateFrom: dates[0],
      dateTo: dates[dates.length - 1],
      totalIn,
      totalOut,
      sample: normalized.slice(0, 12),
    });
  } catch (e) {
    console.error("import.preview", e);
    return Response.json({ error: String(e) }, { status: 400 });
  }
}
