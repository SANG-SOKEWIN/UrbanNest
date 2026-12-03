/** Row Level Security and privileges, checked against a real Supabase database. */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as queries from "@/lib/properties/queries";
import { defaultQuery } from "@/lib/search";
import { anonClient, serviceClient } from "./helpers";

const service = serviceClient();
const anon = anonClient();
const DENIED = "42501"; // insufficient_privilege, also raised by a failed policy check
const PRIVATE = ["leads", "viewing_requests", "agent_profiles", "notification_logs"] as const;

const draft = {
  id: "UN-999001", slug: "rls-test-draft", title: "Unpublished test home", district: "Test", location: "Kampot",
  type: "House" as const, purpose: "sale" as const, sale_price: 1000, bedrooms: 1, bathrooms: 1, area_sqm: 10,
  publication_status: "draft" as const,
};
const userIds: string[] = [];
let amenityId = 0;
let leadId = "";
const person = () => ({
  full_name: "RLS Test Person", phone: "+85512345678", preferred_contact: "phone", kind: "consultation" as const,
  submission_key: randomUUID(), consented_at: new Date().toISOString(),
});

async function signedIn(role?: "admin") {
  const email = `rls-${randomUUID()}@urbannest.example`;
  const password = randomUUID();
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: role ? { role } : {} });
  if (error) throw error;
  userIds.push(data.user.id);
  // Administrators also need an active profile.
  if (role) ok(await service.from("agent_profiles").insert({ user_id: data.user.id, email, full_name: "RLS Test Admin" }));
  const client = anonClient();
  const session = await client.auth.signInWithPassword({ email, password });
  if (session.error) throw session.error;
  return client;
}

function ok<T>(result: { data: T; error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

beforeAll(async () => {
  ok(await service.from("properties").upsert(draft));
  ok(await service.from("property_images").upsert({ property_id: draft.id, position: 0, path: "/draft.jpg", alt: "Draft" }, { onConflict: "property_id,position" }));
  amenityId = ok(await service.from("amenities").insert({ name: "RLS secret amenity" }).select("id").single())!.id;
  ok(await service.from("property_amenities").insert({ property_id: draft.id, amenity_id: amenityId }));
  leadId = ok(await service.from("leads").insert(person()).select("id").single())!.id;
});

afterAll(async () => {
  await service.from("leads").delete().eq("id", leadId);
  await service.from("properties").delete().eq("id", draft.id);
  await service.from("amenities").delete().eq("id", amenityId);
  await service.from("agent_profiles").delete().like("email", "rls-%@urbannest.example");
  for (const id of userIds) await service.auth.admin.deleteUser(id);
});

describe("anonymous visitors", () => {
  it("cannot see unpublished listings or anything belonging to them", async () => {
    expect((await anon.from("properties").select("id").eq("id", draft.id)).data).toEqual([]);
    expect((await anon.from("property_images").select("id").eq("property_id", draft.id)).data).toEqual([]);
    expect((await anon.from("property_amenities").select("amenity_id").eq("property_id", draft.id)).data).toEqual([]);
    expect((await anon.from("amenities").select("id").eq("id", amenityId)).data).toEqual([]);
    expect(await queries.getPropertyBySlug(anon, draft.slug)).toBeNull();
    expect((await queries.searchProperties(anon, defaultQuery)).total).toBe(18);
    expect(await queries.getSummariesByIds(anon, [draft.id])).toEqual([]);
    expect(await queries.getRelatedProperties(anon, draft.id)).toEqual([]);
  });

  it("cannot create, modify or delete listings", async () => {
    expect((await anon.from("properties").insert({ ...draft, id: "UN-999002", slug: "x" })).error?.code).toBe(DENIED);
    expect((await anon.from("properties").update({ title: "Hacked" }).eq("id", "UN-1042")).error?.code).toBe(DENIED);
    expect((await anon.from("properties").delete().eq("id", "UN-1042")).error?.code).toBe(DENIED);
    expect((await anon.from("property_images").delete().eq("property_id", "UN-1042")).error?.code).toBe(DENIED);
    expect((await anon.from("amenities").insert({ name: "Injected" })).error?.code).toBe(DENIED);
    expect((await anon.from("property_amenities").delete().eq("property_id", "UN-1042")).error?.code).toBe(DENIED);
    expect((await service.from("properties").select("title").eq("id", "UN-1042").single()).data?.title).toBe("The Frangipani Villa");
  });

  it.each(PRIVATE)("cannot read or write %s", async (table) => {
    expect((await anon.from(table).select("*")).error?.code).toBe(DENIED);
    expect((await anon.from(table).delete().neq("id", randomUUID())).error?.code).toBe(DENIED);
  });

  it("cannot submit leads yet", async () => {
    expect((await anon.from("leads").insert(person())).error?.code).toBe(DENIED);
  });
});

describe("signed-in users without the admin role", () => {
  it("see no private data and cannot change listings", async () => {
    const user = await signedIn();
    for (const table of PRIVATE) expect((await user.from(table).select("*")).data, table).toEqual([]);
    expect((await user.from("properties").select("id").eq("id", draft.id)).data).toEqual([]);
    expect((await user.from("properties").update({ title: "Hacked" }).eq("id", "UN-1042").select()).data).toEqual([]);
    // Listings are archived, never deleted: no signed-in role has the privilege.
    expect((await user.from("properties").delete().eq("id", "UN-1042")).error?.code).toBe(DENIED);
    expect((await user.from("properties").insert({ ...draft, id: "UN-999003", slug: "y" })).error?.code).toBe(DENIED);
  });
});

describe("administrators", () => {
  it("can read private data and manage listings, but not rewrite the notification log", async () => {
    const admin = await signedIn("admin");
    expect((await admin.from("leads").select("id").eq("id", leadId)).data).toHaveLength(1);
    expect((await admin.from("properties").select("id").eq("id", draft.id)).data).toHaveLength(1);
    expect((await admin.from("properties").update({ title: "Reviewed draft" }).eq("id", draft.id).select()).data).toHaveLength(1);
    expect((await admin.from("notification_logs").insert({ channel: "email", lead_id: leadId, notification_type: "new_consultation" })).error?.code).toBe(DENIED);
  });
});

describe("data validation", () => {
  const CHECK = "23514";
  const UNIQUE = "23505";

  it("keeps sale prices and monthly rents apart", async () => {
    for (const bad of [{ monthly_rent: 500 }, { sale_price: null }, { purpose: "rent" as const }, { sale_price: -1 }]) {
      expect((await service.from("properties").update(bad).eq("id", draft.id)).error?.code, JSON.stringify(bad)).toBe(CHECK);
    }
  });
  it("rejects duplicate slugs and image positions", async () => {
    expect((await service.from("properties").update({ slug: "frangipani-villa" }).eq("id", draft.id)).error?.code).toBe(UNIQUE);
    expect((await service.from("property_images").insert({ property_id: draft.id, position: 0, path: "/b.jpg", alt: "B" })).error?.code).toBe(UNIQUE);
  });
  it("moves updated_at only when something changes", async () => {
    const read = async () => (await service.from("properties").select("updated_at, title").eq("id", draft.id).single()).data!;
    const before = await read();
    await service.from("properties").update({ title: before.title }).eq("id", draft.id);
    expect((await read()).updated_at).toBe(before.updated_at);
    await service.from("properties").update({ title: "Changed" }).eq("id", draft.id);
    expect((await read()).updated_at).not.toBe(before.updated_at);
  });
});
