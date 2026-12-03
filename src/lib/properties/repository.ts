/**
 * The only module that knows where listings come from. Every function is async so that
 * a database (Supabase, in a later phase) can replace the local array without changing callers.
 */
import { properties } from "@/data/properties";
import { filterProperties, PAGE_SIZE, sortProperties, type SearchQuery } from "@/lib/search";
import { LOCATIONS, type Location, type Property, type PropertySummary } from "@/types/property";

export function toSummary(p: Property): PropertySummary {
  const { id, slug, title, district, location, type, status, price, bedrooms, bathrooms, area, cover, availability } = p;
  return { id, slug, title, district, location, type, status, price, bedrooms, bathrooms, area, cover, availability };
}

/** Results are cumulative: page 2 returns the first two pages, so "load more" survives a refresh. */
export async function searchProperties(query: SearchQuery) {
  const matches = sortProperties(filterProperties(properties, query), query.sort);
  return { items: matches.slice(0, query.page * PAGE_SIZE).map(toSummary), total: matches.length };
}

export async function getAllSummaries() {
  return properties.map(toSummary);
}

export async function getAllSlugs() {
  return properties.map((p) => p.slug);
}

export async function getPropertyBySlug(slug: string) {
  return properties.find((p) => p.slug === slug) ?? null;
}

export async function getFeaturedProperties(limit = 6) {
  return sortProperties(properties.filter((p) => p.featured), "featured").slice(0, limit).map(toSummary);
}

/** Same buy/rent status only, preferring the same location, then type, then a similar price. */
export async function getRelatedProperties(property: Property, limit = 3) {
  const score = (p: Property) =>
    (p.location === property.location ? 4 : 0) +
    (p.type === property.type ? 2 : 0) +
    (1 - Math.min(Math.abs(p.price - property.price) / property.price, 1));

  return properties
    .filter((p) => p.id !== property.id && p.status === property.status && p.availability !== "unavailable")
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit)
    .map(toSummary);
}

export async function getLocationCounts() {
  return Object.fromEntries(
    LOCATIONS.map((name) => [name, properties.filter((p) => p.location === name).length]),
  ) as Record<Location, number>;
}
