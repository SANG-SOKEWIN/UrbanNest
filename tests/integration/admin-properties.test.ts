/** Listing management rules, through an administrator's own session. */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as queries from "@/lib/properties/queries";
import { defaultQuery } from "@/lib/search";
import { createAdmin } from "../../scripts/admin";
import { anonClient, serviceClient } from "./helpers";

const service = serviceClient();
const anon = anonClient();
const admin = anonClient();
const email = `props-${randomUUID()}@urbannest.example`;
const password = randomUUID();
let userId = "";

const listing = (patch: object = {}) => ({
  title: "Integration Pavilion", slug: "integration-pavilion", district: "Test", location: "Kampot", type: "House", purpose: "sale",
  price: 1000, bedrooms: 1, bathrooms: 1, area: 50, availability: "available", featured: false, description: ["Test."],
  features: ["F"], amenities: ["Parking", "Integration amenity"], images: [{ path: "/images/editorial/about.jpg", alt: "Room" }], ...patch,
});

beforeAll(async () => {
  userId = await createAdmin(service, { email, name: "Property Admin", password });
  const { error } = await admin.auth.signInWithPassword({ email, password });
  if (error) throw error;
});
afterAll(async () => {
  await service.from("properties").delete().like("slug", "integration-pavilion%");
  await service.from("amenities").delete().eq("name", "Integration amenity");
  await service.from("agent_profiles").delete().eq("email", email);
  await service.auth.admin.deleteUser(userId);
});

const publicCount = async () => (await queries.searchProperties(anon, defaultQuery)).total;

describe("listing management", () => {
  let id = "";

  it("creates a draft that the public cannot see", async () => {
    const result = await admin.rpc("save_property", { p: listing() });
    expect(result.error).toBeNull();
    id = result.data!;
    expect(id).toMatch(/^UN-\d{4,}$/);
    expect(await queries.getPropertyBySlug(anon, "integration-pavilion")).toBeNull();
    expect(await publicCount()).toBe(18);
  });

  it("publishes, edits atomically and archives", async () => {
    expect((await admin.rpc("set_publication", { p_id: id, p_status: "published" })).error).toBeNull();
    expect(await publicCount()).toBe(19);
    await admin.rpc("save_property", { p: listing({ id, price: 2500, purpose: "rent", amenities: ["Parking"] }) });
    expect(await queries.getPropertyBySlug(anon, "integration-pavilion")).toMatchObject({ price: 2500, status: "rent", amenities: ["Parking"] });

    const bad = await admin.rpc("save_property", { p: listing({ id, title: "Changed", price: -5 }) });
    expect(bad.error).toBeTruthy();
    expect((await queries.getPropertyBySlug(anon, "integration-pavilion"))?.title).toBe("Integration Pavilion");

    await admin.rpc("set_publication", { p_id: id, p_status: "archived" });
    expect(await publicCount()).toBe(18);
  });

  it("will not publish without a photograph, or leave a published listing without one", async () => {
    const other = (await admin.rpc("save_property", { p: listing({ slug: "integration-pavilion-2", images: [] }) })).data!;
    expect((await admin.rpc("set_publication", { p_id: other, p_status: "published" })).error?.code).toBe("UN005");
    await admin.rpc("set_publication", { p_id: id, p_status: "published" });
    expect((await admin.rpc("save_property", { p: listing({ id, images: [] }) })).error?.code).toBe("UN005");
    await admin.rpc("set_publication", { p_id: id, p_status: "archived" });
  });

  it("rejects duplicate web addresses and never deletes", async () => {
    expect((await admin.rpc("save_property", { p: listing({ slug: "frangipani-villa" }) })).error?.code).toBe("23505");
    expect((await admin.from("properties").delete().eq("id", id)).error?.code).toBe("42501");
  });

  it("is closed to everyone else, including storage uploads", async () => {
    expect((await anon.rpc("save_property", { p: listing({ slug: "x" }) })).error?.code).toBe("42501");
    expect((await anon.rpc("set_publication", { p_id: "UN-1042", p_status: "archived" })).error?.code).toBe("42501");
    const upload = await anon.storage.from("property-images").upload(`${randomUUID()}.png`, new Uint8Array([1]), { contentType: "image/png" });
    expect(upload.error).toBeTruthy();
    const wrongType = await admin.storage.from("property-images").upload(`${randomUUID()}.html`, new Uint8Array([60]), { contentType: "text/html" });
    expect(wrongType.error).toBeTruthy();
  });
});
