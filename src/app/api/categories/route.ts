import { getCategories } from "@/lib/finance/aggregate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getCategories());
  } catch (e) {
    console.error("categories", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
