import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword } from "@/lib/auth";
import { AUTH_COOKIE, SESSION_DURATION_MS, createSessionToken } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { password } = await req.json();
    const [row] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.key, "auth_password_hash"));
    if (!row?.value) {
      return Response.json({ error: "No password configured" }, { status: 400 });
    }
    const ok = await verifyPassword(password ?? "", row.value);
    if (!ok) return Response.json({ error: "Incorrect password" }, { status: 401 });

    const token = await createSessionToken();
    const jar = await cookies();
    jar.set(AUTH_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION_MS / 1000,
    });
    return Response.json({ ok: true });
  } catch (e) {
    console.error("auth.login", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
