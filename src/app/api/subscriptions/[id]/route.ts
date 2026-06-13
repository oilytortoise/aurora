import { db } from "@/lib/db";
import { recurringSubscriptions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const b = await req.json();
    const update: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (b.status) update.status = b.status;
    const [row] = await db
      .update(recurringSubscriptions)
      .set(update)
      .where(eq(recurringSubscriptions.id, Number(id)))
      .returning();
    return Response.json(row);
  } catch (e) {
    console.error("subscriptions.PATCH", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
