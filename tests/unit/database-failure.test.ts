/**
 * Failure handling with no database at all: a real client pointed at a closed port.
 * Proves errors surface instead of becoming empty or substitute results.
 */
import { describe, expect, it } from "vitest";
import * as queries from "@/lib/properties/queries";
import { defaultQuery } from "@/lib/search";
import { createDatabaseClient } from "@/lib/supabase/client";
import { requireEnv } from "@/lib/supabase/config";

const db = createDatabaseClient("http://127.0.0.1:1", "not-a-key");

describe("when the database is unreachable", () => {
  it.each([
    ["search", () => queries.searchProperties(db, defaultQuery)],
    ["featured", () => queries.getFeaturedProperties(db)],
    ["detail", () => queries.getPropertyBySlug(db, "frangipani-villa")],
    ["related", () => queries.getRelatedProperties(db, "UN-1042")],
    ["saved", () => queries.getSummariesByIds(db, ["UN-1042"])],
    ["counts", () => queries.getLocationCounts(db)],
  ])("%s rejects", async (_, run) => {
    await expect(run()).rejects.toThrow(/Could not load/);
  });

  it("names a missing variable without revealing values", () => {
    const previous = process.env.SUPABASE_URL;
    delete process.env.SUPABASE_URL;
    expect(() => requireEnv("SUPABASE_URL")).toThrow("Missing environment variable SUPABASE_URL");
    if (previous) process.env.SUPABASE_URL = previous;
  });
});
