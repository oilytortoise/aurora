import { getNetWorth } from "@/lib/finance/aggregate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getNetWorth());
  } catch (e) {
    console.error("networth", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
