import { type Source } from "@/lib/db/schema";
import { getAdapter } from "@/lib/sources/registry";
import { commitImport } from "@/lib/finance/import-service";

export const dynamic = "force-dynamic";

/**
 * Commit an import: parse → normalize → dedupe → categorize → insert →
 * recompute derived state (transfers, recurring, anomalies, snapshots).
 */
export async function POST(req: Request) {
  try {
    const { source, accountId, csvText, fileName } = (await req.json()) as {
      source: Source;
      accountId: number;
      csvText: string;
      fileName?: string;
    };
    if (!accountId) return Response.json({ error: "accountId required" }, { status: 400 });
    const adapter = getAdapter(source);
    const normalized = await adapter.fetchTransactions({ kind: "file", csvText });
    const report = await commitImport(accountId, source, normalized, fileName ?? null);
    return Response.json(report);
  } catch (e) {
    console.error("import.commit", e);
    return Response.json({ error: String(e) }, { status: 400 });
  }
}
