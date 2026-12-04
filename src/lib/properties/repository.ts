/**
 * The application's only access to listings. Runs on the server with the publishable key,
 * so Row Level Security applies to every request.
 *
 * Caching: results used by many visitors are cached for 60 seconds. Free-text and filtered
 * searches are always live. Errors are never cached.
 */
import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import * as queries from "@/lib/properties/queries";
import type { SearchQuery } from "@/lib/search";
import { createDatabaseClient, type DatabaseClient } from "@/lib/supabase/client";
import { requireEnv } from "@/lib/supabase/config";

export const REVALIDATE_SECONDS = 60;

let client: DatabaseClient | undefined;
const db = () => (client ??= createDatabaseClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_PUBLISHABLE_KEY")));

function cached<A extends unknown[], R>(name: string, load: (...args: A) => Promise<R>) {
  // `cache` also removes duplicate calls within one render (page and metadata).
  return cache((...args: A) =>
    // The database URL is part of the key, so switching projects never serves old entries.
    unstable_cache(load, [name, process.env.SUPABASE_URL ?? ""], { revalidate: REVALIDATE_SECONDS, tags: ["properties"] })(...args),
  );
}

export const searchProperties = (query: SearchQuery) => queries.searchProperties(db(), query);

export const getAmenityText = (ids: string[]) => queries.getAmenityText(db(), ids);

export const getSummariesByIds = (ids: string[]) => queries.getSummariesByIds(db(), ids);

export const getFeaturedProperties = cached("featured", () => queries.getFeaturedProperties(db()));

export const getPropertyBySlug = cached("property", (slug: string) => queries.getPropertyBySlug(db(), slug));

export const getRelatedProperties = cached("related", (id: string) => queries.getRelatedProperties(db(), id));

export const getLocationCounts = cached("location-counts", () => queries.getLocationCounts(db()));
