import { db } from "@/lib/db";
import { accounts } from "@/lib/db/schema";
import { recomputeDerived } from "@/lib/finance/import-service";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const b = await req.json();
    const allowed = ["name", "institution", "type", "currency", "source", "color", "currentBalance", "isActive"];
    const update: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    for (const k of allowed) if (k in b) update[k] = b[k];
    const [row] = await db
      .update(accounts)
      .set(update)
      .where(eq(accounts.id, Number(id)))
      .returning();
    // a balance change shifts net worth — rebuild snapshots
    if ("currentBalance" in b) await recomputeDerived();
    return Response.json(row);
  } catch (e) {
    console.error("accounts.PATCH", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    // FK cascade removes the account's transactions too.
    await db.delete(accounts).where(eq(accounts.id, Number(id)));
    await recomputeDerived();
    return Response.json({ ok: true });
  } catch (e) {
    console.error("accounts.DELETE", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
