import { describe, expect, it } from "vitest";
import { properties } from "@/data/properties";
import { searchProperties, getRelatedProperties } from "@/lib/properties/repository";
import { countFilters, defaultQuery, filterProperties, parseQuery, sortProperties, toQueryString, type SearchQuery } from "@/lib/search";
import { LOCATIONS } from "@/types/property";

const find = (patch: Partial<SearchQuery>) => filterProperties(properties, { ...defaultQuery, ...patch });
const ids = (list: { id: string }[]) => list.map((p) => p.id).sort();

describe("dataset", () => {
  it("has at least 16 listings with unique ids and slugs, in every location", () => {
    expect(properties.length).toBeGreaterThanOrEqual(16);
    expect(new Set(properties.map((p) => p.id)).size).toBe(properties.length);
    expect(new Set(properties.map((p) => p.slug)).size).toBe(properties.length);
    for (const location of LOCATIONS) expect(find({ location }).length).toBeGreaterThan(0);
  });
});

describe("text search", () => {
  it("matches name, district and city regardless of case", () => {
    expect(find({ q: "FRANGIPANI" }).map((p) => p.slug)).toEqual(["frangipani-villa"]);
    expect(find({ q: "otres" }).every((p) => p.district === "Otres")).toBe(true);
    expect(ids(find({ q: "siem reap" }))).toEqual(ids(find({ location: "Siem Reap" })));
  });
  it("returns nothing for an unknown term", () => expect(find({ q: "atlantis" })).toEqual([]));
});

describe("combined filters", () => {
  it("applies every filter at once", () => {
    const query: Partial<SearchQuery> = { status: "rent", location: "Phnom Penh", type: "Apartment", minPrice: 500, maxPrice: 1000, beds: 1, baths: 1 };
    const result = find(query);
    expect(result.map((p) => p.slug)).toEqual(["riverside-heritage-apartment"]);
  });
  it("treats bedrooms and bathrooms as minimums", () => {
    const result = find({ beds: 4, baths: 4 });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((p) => p.bedrooms >= 4 && p.bathrooms >= 4)).toBe(true);
  });
  it("includes both price bounds", () => {
    expect(find({ status: "sale", minPrice: 685000, maxPrice: 685000 }).map((p) => p.id)).toEqual(["UN-1042"]);
  });
});

describe("sale and rental separation", () => {
  it("never mixes statuses", () => {
    expect(find({ status: "sale" }).every((p) => p.status === "sale")).toBe(true);
    expect(find({ status: "rent" }).every((p) => p.status === "rent")).toBe(true);
    expect(find({ status: "sale" }).length + find({ status: "rent" }).length).toBe(properties.length);
  });
  it("ignores price bounds until buy or rent is chosen", () => {
    expect(find({ maxPrice: 1000 })).toHaveLength(properties.length);
    expect(parseQuery({ max: "1000" }).maxPrice).toBeNull();
  });
});

describe("sorting", () => {
  it.each([["price-asc", 1], ["price-desc", -1]] as const)("%s orders each status group, sales first", (sort, direction) => {
    const result = sortProperties(properties, sort);
    const firstRent = result.findIndex((p) => p.status === "rent");
    for (const group of [result.slice(0, firstRent), result.slice(firstRent)]) {
      expect(new Set(group.map((p) => p.status)).size).toBe(1);
      const prices = group.map((p) => p.price);
      expect(prices).toEqual([...prices].sort((a, b) => (a - b) * direction));
    }
  });
  it("puts newest first", () => {
    const dates = sortProperties(properties, "newest").map((p) => p.listedAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });
  it("puts featured listings first", () => {
    const flags = sortProperties(properties, "featured").map((p) => p.featured);
    expect(flags.lastIndexOf(true)).toBeLessThan(flags.indexOf(false));
  });
  it("does not mutate its input", () => {
    const before = properties.map((p) => p.id);
    sortProperties(properties, "price-asc");
    expect(properties.map((p) => p.id)).toEqual(before);
  });
});

describe("URL persistence", () => {
  it("round-trips every parameter", () => {
    const query: SearchQuery = { q: "river", status: "rent", location: "Phnom Penh", type: "Apartment", minPrice: 500, maxPrice: 2000, beds: 1, baths: 1, sort: "price-desc", page: 2 };
    const string = toQueryString(query);
    expect(string).toContain("location=phnom-penh");
    expect(parseQuery(Object.fromEntries(new URLSearchParams(string)))).toEqual(query);
  });
  it("omits defaults", () => expect(toQueryString(defaultQuery)).toBe(""));
  it("ignores invalid input", () => {
    const query = parseQuery({ status: "lease", location: "paris", type: "castle", beds: "-2", baths: "abc", sort: "random", page: "0" });
    expect(query).toEqual(defaultQuery);
    expect(countFilters(query)).toBe(0);
  });
  it("uses the first of repeated parameters", () => expect(parseQuery({ status: ["rent", "sale"] }).status).toBe("rent"));
});

describe("repository", () => {
  it("returns cumulative pages", async () => {
    const first = await searchProperties(defaultQuery);
    const second = await searchProperties({ ...defaultQuery, page: 2 });
    expect(first.items).toHaveLength(9);
    expect(second.items.slice(0, 9)).toEqual(first.items);
    expect(second.total).toBe(properties.length);
  });
  it("recommends other available homes with the same status", async () => {
    const related = await getRelatedProperties(properties[0]);
    expect(related).toHaveLength(3);
    expect(related.every((p) => p.id !== properties[0].id && p.status === properties[0].status && p.availability !== "unavailable")).toBe(true);
  });
});
