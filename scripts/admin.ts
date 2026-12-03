/**
 * Creates (or re-activates) an administrator. Run it yourself; the password is typed at a
 * hidden prompt and is never stored or printed.
 *   npm run admin:create
 */
import { existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import { createDatabaseClient, type DatabaseClient } from "@/lib/supabase/client";
import { requireEnv } from "@/lib/supabase/config";

export const MIN_PASSWORD = 12;

export async function createAdmin(db: DatabaseClient, details: { email: string; name: string; password: string }) {
  const email = details.email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (details.password.length < MIN_PASSWORD) throw new Error(`Use a password of at least ${MIN_PASSWORD} characters.`);

  const list = await db.auth.admin.listUsers({ perPage: 1000 });
  if (list.error) throw new Error(list.error.message);
  const existing = list.data.users.find((u) => u.email === email);
  const attributes = { password: details.password, app_metadata: { role: "admin" } };
  const result = existing
    ? await db.auth.admin.updateUserById(existing.id, attributes)
    : await db.auth.admin.createUser({ email, email_confirm: true, ...attributes });
  if (result.error) throw new Error(result.error.message);

  const profile = await db
    .from("agent_profiles")
    .upsert({ user_id: result.data.user.id, email, full_name: details.name.trim() || "Administrator", is_active: true }, { onConflict: "email" });
  if (profile.error) throw new Error(profile.error.message);
  return result.data.user.id;
}

async function prompt() {
  let hidden = false;
  const output = new Writable({ write(chunk, _, done) { if (!hidden) process.stdout.write(chunk); done(); } });
  const reader = createInterface({ input: process.stdin, output, terminal: true });
  const ask = (question: string) => new Promise<string>((resolve) => reader.question(question, resolve));

  const email = await ask("Administrator email: ");
  const name = await ask("Your name (shown in the dashboard): ");
  process.stdout.write(`Password (at least ${MIN_PASSWORD} characters, not shown): `);
  hidden = true;
  const password = await ask("");
  process.stdout.write("\nType the password again: ");
  const again = await ask("");
  reader.close();
  process.stdout.write("\n");
  if (password !== again) throw new Error("The passwords did not match. Nothing was changed.");
  return { email, name, password };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const url = requireEnv("SUPABASE_URL");
  console.log(`Creating an administrator on ${new URL(url).host}`);
  prompt()
    .then((details) => createAdmin(createDatabaseClient(url, requireEnv("SUPABASE_SECRET_KEY")), details))
    .then(() => console.log("Done. Sign in at /admin/login."))
    .catch((error: Error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
