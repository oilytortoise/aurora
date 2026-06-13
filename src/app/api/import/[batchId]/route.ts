import { db } from "@/lib/db";
import { importBatches, transactions } from "@/lib/db/schema";
import { recomputeDerived } from "@/lib/finance/import-service";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

/** Revert an import batch — delete its transactions and recompute. */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ batchId: string }> },
) {
  try {
    const { batchId } = await params;
    const id = Number(batchId);
    await db.delete(transactions).where(eq(transactions.importBatchId, id));
    await db.update(importBatches).set({ status: "reverted" }).where(eq(importBatches.id, id));
    await recomputeDerived();
    return Response.json({ ok: true });
  } catch (e) {
    console.error("import.revert", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
