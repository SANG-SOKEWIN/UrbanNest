/** Recommendations checked against the real local database through the public key. */
import { describe, expect, it } from "vitest";
import { parseMessage } from "@/lib/concierge/parse";
import { answer, type Catalogue } from "@/lib/concierge/recommend";
import { emptyCriteria, type Block, type Criteria } from "@/lib/concierge/types";
import * as queries from "@/lib/properties/queries";
import { anonClient, serviceClient } from "./helpers";

const db = anonClient();
const catalogue: Catalogue = { search: (q) => queries.searchProperties(db, q), details: (ids) => queries.getAmenityText(db, ids) };
const ask = (message: string, previous: Criteria = emptyCriteria, lang: "en" | "km" = "en") => answer(previous, parseMessage(message), lang, catalogue);
const properties = (blocks: Block[]) => blocks.flatMap((b) => (b.kind === "properties" ? b.items : []));
const texts = (blocks: Block[]) => blocks.flatMap((b) => (b.kind === "text" ? [b.text] : [])).join(" ");

describe("grounded recommendations", () => {
  it("returns only database listings, with exact figures and reasons", async () => {
    const { blocks } = await ask("Find a villa in Phnom Penh under $700,000");
    const items = properties(blocks);
    expect(items.map((i) => i.property.slug)).toEqual(["frangipani-villa"]);
    const row = (await serviceClient().from("properties").select("sale_price, title, bedrooms").eq("id", items[0].property.id).single()).data!;
    expect(items[0].property).toMatchObject({ price: row.sale_price, title: row.title, bedrooms: row.bedrooms });
    expect(items[0].reasons).toEqual(["In Phnom Penh", "A villa", "$685,000 is within your budget"]);
  });
  it("filters by amenity and never offers an unavailable home", async () => {
    const pool = properties((await ask("buy with a swimming pool")).blocks);
    const text = await queries.getAmenityText(db, pool.map((i) => i.property.id));
    for (const item of pool) expect(text.get(item.property.id)!.some((t) => /pool/i.test(t))).toBe(true);
    const all = await ask("buy a house in Siem Reap");
    expect(properties(all.blocks).map((i) => i.property.slug)).not.toContain("slor-kram-white-house");
  });
  it("says plainly when nothing matches", async () => {
    const { blocks } = await ask("buy a villa in Kampot under $50,000");
    expect(properties(blocks)).toEqual([]);
    expect(texts(blocks)).toContain("No listings match");
    expect(blocks.some((b) => b.kind === "options")).toBe(true);
  });
  it("asks only when there is too little to go on", async () => {
    const vague = await ask("Find properties suitable for my budget");
    expect(texts(vague.blocks)).toContain("buy or rent");
    expect(properties(vague.blocks)).toEqual([]);
    expect(properties((await ask("Show me apartments available for rent")).blocks).length).toBeGreaterThan(0);
  });
  it("keeps context over several turns, in Khmer", async () => {
    const first = await ask("ខ្ញុំចង់ជួលអាផាតមិន", emptyCriteria, "km");
    const second = await ask("នៅសៀមរាប", first.criteria, "km");
    expect(second.criteria).toMatchObject({ status: "rent", type: "Apartment", location: "Siem Reap" });
    expect(properties(second.blocks).map((i) => i.property.slug)).toEqual(["wat-bo-garden-apartment"]);
    expect(texts(second.blocks)).toContain("រកឃើញ 1");
  });
  it("compares locations from counted listings", async () => {
    const { blocks } = await ask("Compare properties in Kampot and Siem Reap");
    const rows = blocks.flatMap((b) => (b.kind === "compare" ? b.rows : []));
    expect(rows.map((r) => r.location)).toEqual(["Siem Reap", "Kampot"]);
    for (const row of rows) {
      const count = await serviceClient().from("properties").select("id", { count: "exact", head: true }).eq("location", row.location).eq("publication_status", "published").neq("availability", "unavailable");
      expect(row.total).toBe(count.count);
      expect(row.forSale + row.forRent).toBe(row.total);
    }
  });
});
