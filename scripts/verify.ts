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

  if (failures) process.exitCode = 1;
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
