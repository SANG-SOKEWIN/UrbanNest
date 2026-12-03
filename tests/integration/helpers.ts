import { existsSync } from "node:fs";
import { createDatabaseClient } from "@/lib/supabase/client";
import { requireEnv } from "@/lib/supabase/config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export const url = requireEnv("SUPABASE_URL");
const isLocal = ["127.0.0.1", "localhost"].includes(new URL(url).hostname);

// These tests create and delete rows and users, so they refuse a hosted project by default.
if (!isLocal && process.env.ALLOW_REMOTE_DB_TESTS !== "yes") {
  throw new Error("Database tests write data. Use the local stack, or set ALLOW_REMOTE_DB_TESTS=yes for a disposable project.");
}

/** What the website uses: Row Level Security applies. */
export const anonClient = () => createDatabaseClient(url, requireEnv("SUPABASE_PUBLISHABLE_KEY"));
/** Server-only key that bypasses Row Level Security; used to arrange test data. */
export const serviceClient = () => createDatabaseClient(url, requireEnv("SUPABASE_SECRET_KEY"));
