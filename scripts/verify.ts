/**
 * Read-only health check for any environment, including a hosted project: confirms the
 * seeded listings are readable and that anonymous visitors are locked out of the rest.
 * Uses only the publishable key. The write probes target an id that cannot exist.
 */
import { existsSync } from "node:fs";
import * as queries from "@/lib/properties/queries";
import { defaultQuery } from "@/lib/search";
import { createDatabaseClient } from "@/lib/supabase/client";
import { requireEnv } from "@/lib/supabase/config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = requireEnv("SUPABASE_URL");
const db = createDatabaseClient(url, requireEnv("SUPABASE_PUBLISHABLE_KEY"));
const DENIED = "42501";
let failures = 0;

function report(name: string, passed: boolean, detail = "") {
  if (!passed) failures += 1;
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}${detail && ` (${detail})`}`);
}

async function main() {
  console.log(`Checking ${new URL(url).host}`);

  const search = await queries.searchProperties(db, defaultQuery);
  report("18 published listings", search.total === 18, `found ${search.total}`);
  const detail = await queries.getPropertyBySlug(db, "frangipani-villa");
  report("detail with images and amenities", detail?.gallery.length === 4 && detail.amenities.length > 0);
  report("related listings function", (await queries.getRelatedProperties(db, "UN-1042")).length === 3);

  for (const table of ["leads", "viewing_requests", "agent_profiles", "notification_logs"] as const) {
    const { error } = await db.from(table).select("id").limit(1);
    report(`anonymous cannot read ${table}`, error?.code === DENIED);
  }
  const update = await db.from("properties").update({ title: "x" }).eq("id", "UN-0");
  report("anonymous cannot update listings", update.error?.code === DENIED);
  const remove = await db.from("properties").delete().eq("id", "UN-0");
  report("anonymous cannot delete listings", remove.error?.code === DENIED);

  // Phase 4. Anonymous calls are refused before the function runs, so nothing changes.
  const nobody = "00000000-0000-0000-0000-000000000000";
  const claim = await db.rpc("claim_notification", { p_id: nobody });
  report("anonymous cannot call enquiry functions", claim.error?.code === DENIED, claim.error?.code ?? "");
  const limits = await db.from("rate_limits").select("bucket").limit(1);
  report("anonymous cannot read rate_limits", limits.error?.code === DENIED, limits.error?.code ?? "");

  // Phase 5. All refused for anonymous callers, so nothing changes.
  const events = await db.from("lead_events").select("id").limit(1);
  report("anonymous cannot read lead history", events.error?.code === DENIED, events.error?.code ?? "");
  const save = await db.rpc("save_property", { p: {} });
  report("anonymous cannot save listings", save.error?.code === DENIED, save.error?.code ?? "");
  const publish = await db.rpc("set_publication", { p_id: "UN-0", p_status: "archived" });
  report("anonymous cannot change publication", publish.error?.code === DENIED, publish.error?.code ?? "");
  report("anonymous is not an administrator", (await db.rpc("is_admin")).data === false);

  const quota = await db.rpc("consume_ai_quota", { p_visitor: "x", p_visitor_limit: 0, p_pool: "public", p_pool_limit: 0, p_minute_limit: 0 });
  report("anonymous cannot spend the AI budget", quota.error?.code === DENIED, quota.error?.code ?? "");

  if (failures) process.exitCode = 1;
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
