import { getSubscriptions } from "@/lib/finance/aggregate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getSubscriptions());
  } catch (e) {
    console.error("subscriptions", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
