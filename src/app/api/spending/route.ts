import { getSpending } from "@/lib/finance/aggregate";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const months = Number(searchParams.get("months") ?? 12);
    return Response.json(await getSpending(months));
  } catch (e) {
    console.error("spending", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
