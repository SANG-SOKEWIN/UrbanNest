/** Pure logic and seed data. No database involved. */
import { describe, expect, it } from "vitest";
import { properties } from "@scripts/data/properties";
import { countFilters, defaultQuery, parseQuery, toQueryString, type SearchQuery } from "@/lib/search";

describe("seed dataset", () => {
  it("has 18 listings with unique ids and slugs", () => {
    expect(properties).toHaveLength(18);
    expect(new Set(properties.map((p) => p.id)).size).toBe(18);
    expect(new Set(properties.map((p) => p.slug)).size).toBe(18);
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
  it("ignores price bounds until buy or rent is chosen", () => expect(parseQuery({ max: "1000" }).maxPrice).toBeNull());
  it("uses the first of repeated parameters", () => expect(parseQuery({ status: ["rent", "sale"] }).status).toBe("rent"));
  it("clamps huge numbers and strips control characters", () => {
    const query = parseQuery({ status: "sale", min: "999999999999999999999", beds: "1e30", q: "ri\u0000ver\n" });
    expect(query.minPrice).toBe(1_000_000_000);
    expect(query.beds).toBe(1_000_000_000);
    expect(query.q).toBe("river");
  });
});
