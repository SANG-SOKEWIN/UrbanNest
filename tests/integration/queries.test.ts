/** Runs against a real, seeded Supabase database through the anonymous (publishable) key. */
import { describe, expect, it } from "vitest";
import { properties } from "@scripts/data/properties";
import * as queries from "@/lib/properties/queries";
import { defaultQuery, PAGE_SIZE, type SearchQuery } from "@/lib/search";
import { LOCATIONS } from "@/types/property";
import { anonClient } from "./helpers";

const db = anonClient();
const search = (patch: Partial<SearchQuery> = {}) => queries.searchProperties(db, { ...defaultQuery, page: 10, ...patch });
const items = async (patch: Partial<SearchQuery> = {}) => (await search(patch)).items;
const ids = (list: { id: string }[]) => list.map((p) => p.id).sort();
const seeded = (predicate: (p: (typeof properties)[number]) => boolean) => ids(properties.filter(predicate));

describe("retrieval and migration fidelity", () => {
  it.each(properties.map((p) => [p.slug, p] as const))("%s matches its source record exactly", async (slug, source) => {
    expect(await queries.getPropertyBySlug(db, slug)).toEqual(source);
  });
  it("returns null for an unknown slug", async () => expect(await queries.getPropertyBySlug(db, "no-such-home")).toBeNull());
  it("returns only the published ids that were asked for", async () => {
    expect(ids(await queries.getSummariesByIds(db, ["UN-1042", "UN-4011", "UN-9999"]))).toEqual(["UN-1042", "UN-4011"]);
  });
  it("counts listings per location", async () => {
    expect(await queries.getLocationCounts(db)).toEqual(
      Object.fromEntries(LOCATIONS.map((l) => [l, properties.filter((p) => p.location === l).length])),
    );
  });
  it("returns the six featured homes, newest first", async () => {
    const expected = properties.filter((p) => p.featured).sort((a, b) => b.listedAt.localeCompare(a.listedAt));
    expect((await queries.getFeaturedProperties(db)).map((p) => p.id)).toEqual(expected.map((p) => p.id));
  });
});

describe("text search", () => {
  it("matches name, district and city regardless of case", async () => {
    expect((await items({ q: "FRANGIPANI" })).map((p) => p.slug)).toEqual(["frangipani-villa"]);
    expect(ids(await items({ q: "siem reap" }))).toEqual(seeded((p) => p.location === "Siem Reap"));
    expect(ids(await items({ q: "otres" }))).toEqual(seeded((p) => p.district === "Otres"));
  });
  it("treats wildcard and filter characters literally", async () => {
    for (const q of ["%", "_", "*", "\\", "a,id.eq.UN-1042", "')--", "atlantis"]) {
      expect(await search({ q }), q).toEqual({ items: [], total: 0 });
    }
  });
});

describe("combined filters", () => {
  it("applies every filter at once", async () => {
    const result = await items({ status: "rent", location: "Phnom Penh", type: "Apartment", minPrice: 500, maxPrice: 1000, beds: 1, baths: 1 });
    expect(result.map((p) => p.slug)).toEqual(["riverside-heritage-apartment"]);
  });
  it("treats bedrooms and bathrooms as minimums", async () => {
    expect(ids(await items({ beds: 4, baths: 4 }))).toEqual(seeded((p) => p.bedrooms >= 4 && p.bathrooms >= 4));
  });
  it("includes both price bounds", async () => {
    expect((await items({ status: "sale", minPrice: 685000, maxPrice: 685000 })).map((p) => p.id)).toEqual(["UN-1042"]);
  });
  it("survives extreme numbers", async () => {
    expect((await search({ beds: 1_000_000_000 })).total).toBe(0);
    expect((await search({ status: "sale", minPrice: 1_000_000_000 })).total).toBe(0);
  });
});

describe("sale and rental separation and sorting", () => {
  it("never mixes purposes", async () => {
    for (const status of ["sale", "rent"] as const) {
      expect(ids(await items({ status }))).toEqual(seeded((p) => p.status === status));
    }
  });
  it.each([["price-asc", 1], ["price-desc", -1]] as const)("%s orders each group, sales first", async (sort, direction) => {
    const result = await items({ sort });
    const firstRent = result.findIndex((p) => p.status === "rent");
    expect(result.slice(firstRent).every((p) => p.status === "rent")).toBe(true);
    for (const group of [result.slice(0, firstRent), result.slice(firstRent)]) {
      const prices = group.map((p) => p.price);
      expect(prices).toEqual([...prices].sort((a, b) => (a - b) * direction));
    }
  });
  it("sorts by newest", async () => {
    const expected = [...properties].sort((a, b) => b.listedAt.localeCompare(a.listedAt) || a.id.localeCompare(b.id));
    expect((await items({ sort: "newest" })).map((p) => p.id)).toEqual(expected.map((p) => p.id));
  });
  it("puts featured listings first", async () => {
    const flags = (await items()).map((p) => properties.find((s) => s.id === p.id)!.featured);
    expect(flags.lastIndexOf(true)).toBeLessThan(flags.indexOf(false));
  });
});

describe("pagination", () => {
  it("returns cumulative pages with the full total", async () => {
    const first = await search({ page: 1 });
    const second = await search({ page: 2 });
    expect(first.items).toHaveLength(PAGE_SIZE);
    expect(second.items.slice(0, PAGE_SIZE)).toEqual(first.items);
    expect(second.items).toHaveLength(properties.length);
    expect([first.total, second.total, (await search({ page: 50 })).total]).toEqual([18, 18, 18]);
  });
});

describe("related listings", () => {
  it("recommends other available homes with the same purpose, nearby first", async () => {
    const source = properties[0];
    const related = await queries.getRelatedProperties(db, source.id);
    expect(related).toHaveLength(3);
    expect(related[0].location).toBe(source.location);
    for (const p of related) {
      expect(p.id).not.toBe(source.id);
      expect(p.status).toBe(source.status);
      expect(p.availability).not.toBe("unavailable");
      expect(p.cover.src).toMatch(/^\/images\//);
    }
  });
});
