/** Spends the AI budget in the database, so limits hold across server instances. */
import "server-only";
import { createHmac } from "node:crypto";
import type { AiConfig } from "@/lib/concierge/config";
import { createDatabaseClient } from "@/lib/supabase/client";
import { requireEnv } from "@/lib/supabase/config";

export async function consumeQuota(config: AiConfig, pool: "public" | "tester", address: string) {
  const secret = requireEnv("SUPABASE_SECRET_KEY");
  const db = createDatabaseClient(requireEnv("SUPABASE_URL"), secret);
  // The network address is kept only as a keyed hash.
  const visitor = createHmac("sha256", secret).update(address).digest("hex").slice(0, 32);
  const daily = pool === "tester" ? config.limits.testerDaily : config.limits.publicDaily;

  const { data, error } = await db.rpc("consume_ai_quota", {
    p_visitor: visitor,
    // Testers are limited by their pool, not by the public per-visitor allowance.
    p_visitor_limit: pool === "tester" ? daily : config.limits.visitorDaily,
    p_pool: pool,
    p_pool_limit: daily,
    p_minute_limit: config.limits.perMinute,
  });
  if (error) {
    console.error(`Concierge: quota check failed (${error.code})`);
    return false;
  }
  return data === true;
}
