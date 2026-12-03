import {
  LOCATIONS,
  PROPERTY_TYPES,
  type ListingStatus,
  type Location,
  type Property,
  type PropertyType,
} from "@/types/property";

export const PAGE_SIZE = 9;

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "newest", label: "Newest listings" },
] as const;

export type SortOrder = (typeof SORT_OPTIONS)[number]["value"];

export interface SearchQuery {
  q: string;
  status: ListingStatus | "all";
  location: Location | "";
  type: PropertyType | "";
  /** Price bounds only apply once `status` is "sale" or "rent". */
  minPrice: number | null;
  maxPrice: number | null;
  /** Minimum counts. */
  beds: number | null;
  baths: number | null;
  sort: SortOrder;
  page: number;
}

export const defaultQuery: SearchQuery = {
  q: "", status: "all", location: "", type: "", minPrice: null, maxPrice: null,
  beds: null, baths: null, sort: "featured", page: 1,
};

export const budgetOptions: Record<ListingStatus, number[]> = {
  sale: [200000, 300000, 500000, 750000],
  rent: [600, 1000, 1500, 2500],
};

export const toSlug = (value: string) => value.toLowerCase().replace(/\s+/g, "-");

type RawParams = Record<string, string | string[] | undefined>;

function positiveInt(value: string) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** Reads untrusted URL parameters. Anything unrecognised falls back to the default. */
export function parseQuery(params: RawParams): SearchQuery {
  const get = (key: string) => [params[key]].flat()[0]?.trim() ?? "";
  const status = get("status") === "sale" ? "sale" : get("status") === "rent" ? "rent" : "all";

  return {
    q: get("q").slice(0, 80),
    status,
    location: LOCATIONS.find((v) => toSlug(v) === get("location")) ?? "",
    type: PROPERTY_TYPES.find((v) => toSlug(v) === get("type")) ?? "",
    minPrice: status === "all" ? null : positiveInt(get("min")),
    maxPrice: status === "all" ? null : positiveInt(get("max")),
    beds: positiveInt(get("beds")),
    baths: positiveInt(get("baths")),
    sort: SORT_OPTIONS.find((o) => o.value === get("sort"))?.value ?? "featured",
    page: Math.min(positiveInt(get("page")) ?? 1, 50),
  };
}

/** The canonical query string, without defaults. */
export function toQueryString(query: SearchQuery) {
  const priced = query.status !== "all";
  const entries: [string, string | number | null | false][] = [
    ["q", query.q],
    ["status", priced && query.status],
    ["location", query.location && toSlug(query.location)],
    ["type", query.type && toSlug(query.type)],
    ["min", priced && query.minPrice],
    ["max", priced && query.maxPrice],
    ["beds", query.beds],
    ["baths", query.baths],
    ["sort", query.sort !== "featured" && query.sort],
    ["page", query.page > 1 && query.page],
  ];

  return new URLSearchParams(entries.filter(([, v]) => v).map(([k, v]) => [k, String(v)])).toString();
}

export function propertiesHref(query: Partial<SearchQuery> = {}) {
  const search = toQueryString({ ...defaultQuery, ...query });
  return search ? `/properties?${search}` : "/properties";
}

/** Number of filters in use. Sorting and paging are not filters. */
export function countFilters(query: SearchQuery) {
  return [
    query.q, query.status !== "all", query.location, query.type,
    query.minPrice, query.maxPrice, query.beds, query.baths,
  ].filter(Boolean).length;
}

export function filterProperties(list: Property[], f: SearchQuery) {
  const terms = f.q.toLowerCase().split(/\s+/).filter(Boolean);

  return list.filter((p) => {
    const text = `${p.title} ${p.district} ${p.location}`.toLowerCase();
    return (
      terms.every((term) => text.includes(term)) &&
      (f.status === "all" || p.status === f.status) &&
      (!f.location || p.location === f.location) &&
      (!f.type || p.type === f.type) &&
      (f.status === "all" || f.minPrice === null || p.price >= f.minPrice) &&
      (f.status === "all" || f.maxPrice === null || p.price <= f.maxPrice) &&
      (f.beds === null || p.bedrooms >= f.beds) &&
      (f.baths === null || p.bathrooms >= f.baths)
    );
  });
}

/**
 * Sale prices and monthly rents are not comparable, so price sorting keeps them in
 * separate groups: homes for sale first, then rentals, each ordered by price.
 */
export function sortProperties(list: Property[], sort: SortOrder) {
  const newest = (a: Property, b: Property) => b.listedAt.localeCompare(a.listedAt) || a.id.localeCompare(b.id);
  const byStatus = (a: Property, b: Property) => Number(a.status === "rent") - Number(b.status === "rent");

  const compare: Record<SortOrder, (a: Property, b: Property) => number> = {
    featured: (a, b) => Number(b.featured) - Number(a.featured) || newest(a, b),
    newest,
    "price-asc": (a, b) => byStatus(a, b) || a.price - b.price || newest(a, b),
    "price-desc": (a, b) => byStatus(a, b) || b.price - a.price || newest(a, b),
  };

  return [...list].sort(compare[sort]);
}
