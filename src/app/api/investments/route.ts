import { getInvestments } from "@/lib/finance/aggregate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getInvestments());
  } catch (e) {
    console.error("investments", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
