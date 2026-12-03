/**
 * Listing queries. Each takes a client, so the application (publishable key, Row Level
 * Security applies) and the tests share the same code. Errors are thrown, never replaced
 * with substitute data.
 */
import { PAGE_SIZE, type SearchQuery, type SortOrder } from "@/lib/search";
import type { DatabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";
import {
  LOCATIONS,
  type Availability,
  type Location,
  type Property,
  type PropertyImage,
  type PropertySummary,
} from "@/types/property";

type Row = Database["public"]["Tables"]["properties"]["Row"];

const SUMMARY =
  "id, slug, title, district, location, type, purpose, price, bedrooms, bathrooms, area_sqm, availability, images:property_images!inner(path, alt, position)";

const DETAIL = `${SUMMARY}, description, features, is_featured, listed_on, amenities:property_amenities(position, amenity:amenities(name))`;

type SummaryRow = Pick<
  Row,
  "id" | "slug" | "title" | "district" | "location" | "type" | "purpose" | "price" | "bedrooms" | "bathrooms" | "area_sqm" | "availability"
> & { images: { path: string; alt: string; position: number }[] };

const toAvailability = (value: Row["availability"]): Availability => (value === "under_offer" ? "under-offer" : value);

const toImage = (image: { path: string; alt: string }): PropertyImage => ({ src: image.path, alt: image.alt });

function toSummary(row: SummaryRow): PropertySummary {
  const cover = row.images.find((image) => image.position === 0);
  if (!cover || row.price === null) throw new Error(`Listing ${row.id} has no cover image or price.`);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    district: row.district,
    location: row.location as Location, // constrained by a check in the schema
    type: row.type,
    status: row.purpose,
    price: row.price,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    area: row.area_sqm,
    availability: toAvailability(row.availability),
    cover: toImage(cover),
  };
}

function check<T>(result: { data: T; error: { message: string } | null }, what: string) {
  if (result.error) throw new Error(`Could not load ${what}: ${result.error.message}`);
  return result.data;
}

/** Published listings with their cover image. */
function summaries(db: DatabaseClient, options?: { count: "exact" }) {
  return db
    .from("properties")
    .select(SUMMARY, options)
    .eq("publication_status", "published")
    .eq("images.position", 0);
}

/** `*` and `%` and `_` are wildcards to PostgREST or LIKE; search terms are literal text. */
const escapeLike = (term: string) => term.replace(/[\\%_*]/g, "\\$&");

const ORDER: Record<SortOrder, [column: "purpose" | "price" | "is_featured" | "listed_on", ascending: boolean][]> = {
  featured: [["is_featured", false], ["listed_on", false]],
  newest: [["listed_on", false]],
  // Sale prices and monthly rents are not comparable: sales sort first, then rentals.
  "price-asc": [["purpose", true], ["price", true], ["listed_on", false]],
  "price-desc": [["purpose", true], ["price", false], ["listed_on", false]],
};

/** Filtering, sorting, counting and paging all happen in the database, in one request. */
export async function searchProperties(db: DatabaseClient, query: SearchQuery) {
  let request = summaries(db, { count: "exact" });

  for (const term of query.q.toLowerCase().split(/\s+/).filter(Boolean)) {
    request = request.ilike("search_text", `%${escapeLike(term)}%`);
  }
  if (query.status !== "all") {
    request = request.eq("purpose", query.status);
    if (query.minPrice !== null) request = request.gte("price", query.minPrice);
    if (query.maxPrice !== null) request = request.lte("price", query.maxPrice);
  }
  if (query.location) request = request.eq("location", query.location);
  if (query.type) request = request.eq("type", query.type);
  if (query.beds !== null) request = request.gte("bedrooms", Math.min(query.beds, 1000));
  if (query.baths !== null) request = request.gte("bathrooms", Math.min(query.baths, 1000));

  for (const [column, ascending] of ORDER[query.sort]) request = request.order(column, { ascending });

  // Results are cumulative: page 2 returns the first two pages, so "load more" survives a refresh.
  const result = await request.order("id").range(0, query.page * PAGE_SIZE - 1);
  const rows = check(result, "search results") ?? [];

  return { items: rows.map(toSummary), total: result.count ?? 0 };
}

export async function getFeaturedProperties(db: DatabaseClient, limit = 6) {
  const result = await summaries(db)
    .eq("is_featured", true)
    .order("listed_on", { ascending: false })
    .order("id")
    .limit(limit);
  return (check(result, "featured listings") ?? []).map(toSummary);
}

/** Returns null only when no published listing has the slug; failures throw. */
export async function getPropertyBySlug(db: DatabaseClient, slug: string): Promise<Property | null> {
  const result = await db
    .from("properties")
    .select(DETAIL)
    .eq("publication_status", "published")
    .eq("slug", slug)
    .maybeSingle();
  const row = check(result, "this listing");
  if (!row) return null;

  const images = [...row.images].sort((a, b) => a.position - b.position);

  return {
    ...toSummary({ ...row, images }),
    description: row.description,
    features: row.features,
    amenities: [...row.amenities].sort((a, b) => a.position - b.position).map((link) => link.amenity.name),
    gallery: images.filter((image) => image.position > 0).map(toImage),
    featured: row.is_featured,
    listedAt: row.listed_on,
  };
}

export async function getRelatedProperties(db: DatabaseClient, propertyId: string, limit = 3) {
  // PostgREST cannot filter embedded rows on a function result; toSummary picks the cover.
  const result = await db
    .rpc("related_properties", { property_id: propertyId, max_results: limit })
    .select(SUMMARY);
  return (check(result, "related listings") ?? []).map(toSummary);
}

/** The published listings among `ids`. Anything missing from the result is no longer listed. */
export async function getSummariesByIds(db: DatabaseClient, ids: string[]) {
  if (ids.length === 0) return [];
  const result = await summaries(db).in("id", ids);
  return (check(result, "saved listings") ?? []).map(toSummary);
}

export async function getLocationCounts(db: DatabaseClient) {
  const entries = await Promise.all(
    LOCATIONS.map(async (location) => {
      const result = await db
        .from("properties")
        .select("id", { count: "exact", head: true })
        .eq("publication_status", "published")
        .eq("location", location);
      check(result, "location counts");
      return [location, result.count ?? 0] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<Location, number>;
}

/** Amenity and feature wording of published listings, keyed by id. */
export async function getAmenityText(db: DatabaseClient, ids: string[]) {
  if (ids.length === 0) return new Map<string, string[]>();
  const result = await db
    .from("properties")
    .select("id, features, amenities:property_amenities(amenity:amenities(name))")
    .eq("publication_status", "published")
    .in("id", ids);
  const rows = check(result, "amenities") ?? [];
  return new Map(rows.map((row) => [row.id, [...row.features, ...row.amenities.map((link) => link.amenity.name)]]));
}
