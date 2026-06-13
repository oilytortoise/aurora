import { db } from "@/lib/db";
import { categoryRules, transactions } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

/**
 * Re-categorize a transaction. When `applyToMerchant` is set, this also LEARNS:
 * it upserts a user-defined merchant_exact rule (so future imports auto-apply)
 * and re-tags other transactions from the same merchant.
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const txnId = Number(id);
    const b = await req.json();

    const [txn] = await db.select().from(transactions).where(eq(transactions.id, txnId));
    if (!txn) return Response.json({ error: "not found" }, { status: 404 });

    if (typeof b.categoryId === "number") {
      await db
        .update(transactions)
        .set({ categoryId: b.categoryId, categorySource: "manual" })
        .where(eq(transactions.id, txnId));

      if (b.applyToMerchant && txn.merchant) {
        const pattern = txn.merchant.toLowerCase();
        const existing = await db
          .select()
          .from(categoryRules)
          .where(and(eq(categoryRules.matchType, "merchant_exact"), eq(categoryRules.pattern, pattern)));
        if (existing.length) {
          await db
            .update(categoryRules)
            .set({ categoryId: b.categoryId, hitCount: existing[0].hitCount + 1 })
            .where(eq(categoryRules.id, existing[0].id));
        } else {
          await db.insert(categoryRules).values({
            matchType: "merchant_exact",
            pattern,
            categoryId: b.categoryId,
            priority: 100,
            isUserDefined: true,
            hitCount: 1,
          });
        }
        // re-tag other transactions from this merchant
        await db
          .update(transactions)
          .set({ categoryId: b.categoryId, categorySource: "rule" })
          .where(eq(transactions.merchant, txn.merchant));
      }
    }
    if (typeof b.notes === "string") {
      await db.update(transactions).set({ notes: b.notes }).where(eq(transactions.id, txnId));
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error("transactions.PATCH", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await db.delete(transactions).where(eq(transactions.id, Number(id)));
    return Response.json({ ok: true });
  } catch (e) {
    console.error("transactions.DELETE", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
