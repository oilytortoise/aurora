import { getBudgets } from "@/lib/finance/aggregate";
import { db } from "@/lib/db";
import { budgets } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getBudgets());
  } catch (e) {
    console.error("budgets", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

// Upsert a budget for a category (single current monthly budget per category).
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const periodStart = b.periodStart ?? new Date().toISOString().slice(0, 8) + "01";
    const existing = await db
      .select()
      .from(budgets)
      .where(and(eq(budgets.categoryId, b.categoryId), eq(budgets.periodStart, periodStart)));
    // amount <= 0 removes the budget
    if (!b.amount || b.amount <= 0) {
      if (existing.length) await db.delete(budgets).where(eq(budgets.id, existing[0].id));
      return Response.json({ ok: true, deleted: true });
    }
    if (existing.length) {
      const [row] = await db
        .update(budgets)
        .set({ amount: b.amount, updatedAt: new Date().toISOString() })
        .where(eq(budgets.id, existing[0].id))
        .returning();
      return Response.json(row);
    }
    const [row] = await db
      .insert(budgets)
      .values({
        categoryId: b.categoryId,
        amount: b.amount,
        period: b.period ?? "monthly",
        periodStart,
        method: b.method ?? "zero_based",
      })
      .returning();
    return Response.json(row);
  } catch (e) {
    console.error("budgets.POST", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
