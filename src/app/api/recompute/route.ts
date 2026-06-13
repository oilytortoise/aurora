import { recomputeDerived } from "@/lib/finance/import-service";

export const dynamic = "force-dynamic";

/** Re-run transfer matching, recurring + anomaly detection, and snapshots. */
export async function POST() {
  try {
    await recomputeDerived();
    return Response.json({ ok: true });
  } catch (e) {
    console.error("recompute", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
