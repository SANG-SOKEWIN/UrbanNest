import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export function createDatabaseClient(url: string, key: string) {
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // Fail within a bounded time and let the visitor retry, instead of long silent backoff.
    db: { timeout: 8000, retry: false },
  });
}

export type DatabaseClient = ReturnType<typeof createDatabaseClient>;
