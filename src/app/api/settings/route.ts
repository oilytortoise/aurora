import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(userSettings);
    const map: Record<string, string | null> = {};
    for (const r of rows) map[r.key] = r.value;
    delete map["auth_password_hash"];
    return Response.json({
      authConfigured: !!process.env.AUTH_SECRET,
      settings: map,
    });
  } catch (e) {
    console.error("settings.GET", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as Record<string, string>;
    for (const [key, value] of Object.entries(body)) {
      if (key === "auth_password_hash") continue;
      const existing = await db.select().from(userSettings).where(eq(userSettings.key, key));
      if (existing.length) {
        await db.update(userSettings).set({ value }).where(eq(userSettings.key, key));
      } else {
        await db.insert(userSettings).values({ key, value });
      }
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error("settings.PATCH", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
