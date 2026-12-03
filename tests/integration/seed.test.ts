import { describe, expect, it } from "vitest";
import { seed } from "../../scripts/seed";
import { serviceClient } from "./helpers";

const db = serviceClient();

/** Every seeded row with its identifiers and timestamps. */
async function snapshot() {
  const tables = await Promise.all([
    db.from("properties").select("*").order("id"),
    db.from("property_images").select("*").order("property_id").order("position"),
    db.from("amenities").select("*").order("id"),
    db.from("property_amenities").select("*").order("property_id").order("amenity_id"),
  ]);
  return tables.map(({ data, error }) => {
    if (error) throw new Error(error.message);
    return data;
  });
}

describe("seed script", () => {
  it("creates no duplicates and changes nothing when repeated", async () => {
    await seed(db);
    const before = await snapshot();
    await seed(db);
    await seed(db);
    expect(await snapshot()).toEqual(before);
    expect(before.map((rows) => rows.length)).toEqual([18, 84, 39, 64]);
  });

  it("restores edited seed data and records image credits", async () => {
    await db.from("properties").update({ title: "Edited" }).eq("id", "UN-1042");
    await db.from("property_images").insert({ property_id: "UN-1042", position: 9, path: "/extra.jpg", alt: "Extra" });
    await seed(db);
    const [properties, images] = await snapshot();
    expect(properties.find((p) => "id" in p && p.id === "UN-1042")).toMatchObject({ title: "The Frangipani Villa" });
    expect(images).toHaveLength(84);
    expect(images.every((i) => "credit_source" in i && i.credit_source?.startsWith("https://images.unsplash.com/"))).toBe(true);
  });
});
