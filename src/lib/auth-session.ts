/**
 * Session helpers using Web Crypto so they run in both Node and Edge runtimes
 * (the proxy runs at the edge).
 *
 * The session cookie is a signed token: `${issuedAt}.${hmac(issuedAt)}`.
 * AUTH_SECRET is a random hex string written to .env.local by
 * `npm run set-password`. When AUTH_SECRET is NOT set, Aurora runs UNLOCKED
 * (open mode) — see src/proxy.ts. Setting a password locks it.
 */

export const AUTH_COOKIE = "aurora_session";
export const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export function isAuthConfigured(): boolean {
  return !!process.env.AUTH_SECRET;
}

function getSecret(): string | null {
  return process.env.AUTH_SECRET || null;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let str = "";
  for (let i = 0; i < bytes.length; i++) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(s: string): Uint8Array {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const b64 = (s + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function importKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signSession(payload: string): Promise<string> {
  const secret = getSecret();
  if (!secret) throw new Error("AUTH_SECRET not configured");
  const key = await importKey(secret);
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload),
  );
  return `${payload}.${bytesToBase64Url(new Uint8Array(sig))}`;
}

export async function verifySession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = getSecret();
  if (!secret) return false;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const sigB64 = token.slice(dot + 1);
  let sig: Uint8Array;
  try {
    sig = base64UrlToBytes(sigB64);
  } catch {
    return false;
  }
  const key = await importKey(secret);
  const ok = await crypto.subtle.verify(
    "HMAC",
    key,
    sig as BufferSource,
    new TextEncoder().encode(payload),
  );
  if (!ok) return false;
  const issuedAt = Number.parseInt(payload, 10);
  if (!Number.isFinite(issuedAt)) return false;
  return Date.now() - issuedAt <= SESSION_DURATION_MS;
}

export async function createSessionToken(): Promise<string> {
  return signSession(String(Date.now()));
}
