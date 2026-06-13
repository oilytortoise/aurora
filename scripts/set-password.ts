/**
 * Sets the app password.
 *   npm run set-password
 *
 * Prompts for a password (input hidden), stores a scrypt hash in user_settings,
 * and writes a random AUTH_SECRET to .env.local on first run so the session
 * cookie can be signed. Until a password is set Aurora runs unlocked (open
 * mode); setting one locks it. Restart the dev server after first-time setup.
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { promisify } from "node:util";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline";
import { Writable } from "node:stream";
import * as schema from "../src/lib/db/schema";

const scrypt = promisify(scryptCb) as (
  password: string | Buffer,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(plain, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

function promptHidden(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    let muted = false;
    const out = new Writable({
      write(chunk, encoding, cb) {
        if (!muted) process.stdout.write(chunk, encoding as BufferEncoding);
        cb();
      },
    });
    const rl = readline.createInterface({ input: process.stdin, output: out, terminal: true });
    process.stdout.write(prompt);
    muted = true;
    rl.question("", (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

function ensureAuthSecret(): { created: boolean } {
  const envFile = path.join(ROOT, ".env.local");
  let contents = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
  if (/^AUTH_SECRET=.+$/m.test(contents)) return { created: false };
  const secret = randomBytes(32).toString("hex");
  if (contents.length > 0 && !contents.endsWith("\n")) contents += "\n";
  contents += `AUTH_SECRET=${secret}\n`;
  writeFileSync(envFile, contents, { mode: 0o600 });
  return { created: true };
}

async function main() {
  const dbPath = path.join(ROOT, "data", "db.sqlite");
  if (!existsSync(dbPath)) {
    console.error(`Database not found at ${dbPath}. Run \`npx drizzle-kit push\` first.`);
    process.exit(1);
  }
  if (!process.stdin.isTTY) {
    console.error("set-password requires an interactive terminal.");
    process.exit(1);
  }

  const password = await promptHidden("Enter new password: ");
  if (!password) {
    console.error("Password cannot be empty.");
    process.exit(1);
  }
  const confirm = await promptHidden("Confirm password: ");
  if (password !== confirm) {
    console.error("Passwords do not match.");
    process.exit(1);
  }

  const hash = await hashPassword(password);
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });

  const existing = db
    .select()
    .from(schema.userSettings)
    .where(eq(schema.userSettings.key, "auth_password_hash"))
    .get();
  if (existing) {
    db.update(schema.userSettings)
      .set({ value: hash })
      .where(eq(schema.userSettings.key, "auth_password_hash"))
      .run();
  } else {
    db.insert(schema.userSettings).values({ key: "auth_password_hash", value: hash }).run();
  }
  sqlite.close();

  const { created } = ensureAuthSecret();
  console.log("Password set. Aurora is now locked.");
  if (created) {
    console.log("Generated AUTH_SECRET in .env.local. Restart the dev server for it to take effect.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
