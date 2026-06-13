import { getAccounts } from "@/lib/finance/aggregate";
import { db } from "@/lib/db";
import { accounts } from "@/lib/db/schema";
import { recomputeDerived } from "@/lib/finance/import-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getAccounts());
  } catch (e) {
    console.error("accounts", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const [row] = await db
      .insert(accounts)
      .values({
        name: b.name,
        institution: b.institution ?? "Manual",
        type: b.type ?? "checking",
        currency: b.currency ?? "NZD",
        source: b.source ?? "manual",
        color: b.color ?? "#a78bfa",
        currentBalance: b.currentBalance ?? 0,
      })
      .returning();
    await recomputeDerived();
    return Response.json(row);
  } catch (e) {
    console.error("accounts.POST", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
