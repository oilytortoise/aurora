import { getGoals } from "@/lib/finance/aggregate";
import { db } from "@/lib/db";
import { goals } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getGoals());
  } catch (e) {
    console.error("goals", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const [row] = await db
      .insert(goals)
      .values({
        name: b.name,
        targetAmount: b.targetAmount,
        currentAmount: b.currentAmount ?? 0,
        targetDate: b.targetDate ?? null,
        monthlyContribution: b.monthlyContribution ?? null,
        color: b.color ?? "#22d3ee",
        icon: b.icon ?? "Target",
        status: "active",
      })
      .returning();
    return Response.json(row);
  } catch (e) {
    console.error("goals.POST", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
