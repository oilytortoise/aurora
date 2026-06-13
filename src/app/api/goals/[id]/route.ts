import { db } from "@/lib/db";
import { goals } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const b = await req.json();
    const allowed = [
      "name",
      "targetAmount",
      "currentAmount",
      "targetDate",
      "monthlyContribution",
      "color",
      "icon",
      "status",
    ];
    const update: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    for (const k of allowed) if (k in b) update[k] = b[k];
    const [row] = await db
      .update(goals)
      .set(update)
      .where(eq(goals.id, Number(id)))
      .returning();
    return Response.json(row);
  } catch (e) {
    console.error("goals.PATCH", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await db.delete(goals).where(eq(goals.id, Number(id)));
    return Response.json({ ok: true });
  } catch (e) {
    console.error("goals.DELETE", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
