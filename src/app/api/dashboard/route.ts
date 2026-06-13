import { getDashboard } from "@/lib/finance/aggregate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getDashboard());
  } catch (e) {
    console.error("dashboard", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
