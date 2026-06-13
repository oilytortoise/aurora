import { getCashflow } from "@/lib/finance/aggregate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getCashflow());
  } catch (e) {
    console.error("cashflow", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
