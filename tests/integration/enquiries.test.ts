/**
 * Submission, persistence, notification and access control against a real local database.
 * Telegram is a stand-in HTTP server; nothing leaves this machine.
 */
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { deliverNotification, MAX_ATTEMPTS, retryNotifications } from "@/lib/enquiries/notifications";
import { submitEnquiry, type Dependencies } from "@/lib/enquiries/service";
import { addDays, nowInPhnomPenh } from "@/lib/enquiries/validation";
import { getSummariesByIds } from "@/lib/properties/queries";
import { anonClient, serviceClient } from "./helpers";

const db = serviceClient();
const anon = anonClient();
const CODE = "integration-access-code";
const NAME = `Integration Visitor ${randomUUID().slice(0, 8)}`;

let stub: Server;
let reply: "ok" | "fail" = "ok";
let received: string[] = [];
let delayMs = 0;
let telegram = { enabled: true, token: "000:stub", chatId: "1", apiBase: "" };

beforeAll(async () => {
  stub = createServer((request, response) => {
    let body = "";
    request.on("data", (c) => (body += c));
    request.on("end", () => {
      received.push(JSON.parse(body).text);
      setTimeout(() => {
        response.writeHead(reply === "ok" ? 200 : 500, { "content-type": "application/json" });
        response.end(JSON.stringify(reply === "ok" ? { ok: true } : { ok: false, description: "Internal Server Error" }));
      }, delayMs);
    });
  });
  await new Promise<void>((done) => stub.listen(0, "127.0.0.1", done));
  telegram = { ...telegram, apiBase: `http://127.0.0.1:${(stub.address() as { port: number }).port}` };
});
beforeEach(() => {
  reply = "ok";
  received = [];
  delayMs = 0;
});
afterAll(async () => {
  await db.from("leads").delete().like("full_name", "Integration Visitor%");
  await db.from("rate_limits").delete().neq("bucket", "");
  stub.close();
});

const deps = (patch: Partial<Dependencies> = {}): Dependencies => ({
  accessCode: CODE,
  database: () => db,
  findProperty: async (id) => (await getSummariesByIds(anon, [id]))[0] ?? null,
  telegram,
  clientAddress: randomUUID(),
  limit: 1000,
  hashSecret: "test",
  ...patch,
});

const date = addDays(nowInPhnomPenh().date, 3);
const form = (patch: object = {}) => ({
  submissionKey: randomUUID(), kind: "viewing", propertyId: "UN-1042", fullName: NAME, phone: "012 345 678",
  email: "visitor@urbannest.example", preferredContact: "telegram", message: "PRIVATE-NOTE", date, time: "14:30",
  consent: true, accessCode: CODE, ...patch,
});

async function submit(patch: object = {}, d = deps()) {
  return submitEnquiry(form(patch), d);
}
async function saved(patch: object = {}, d = deps()) {
  const result = await submit(patch, d);
  if (result.status !== "saved") throw new Error(`expected saved, got ${JSON.stringify(result)}`);
  const lead = await db.from("leads").select("*, viewing_requests(*), notification_logs(*)").eq("reference", result.reference).single();
  return { result, lead: lead.data! };
}
const countLeads = async () => (await db.from("leads").select("id", { count: "exact", head: true }).like("full_name", "Integration Visitor%")).count!;
const notification = async (id: string) => (await db.from("notification_logs").select("*").eq("id", id).single()).data!;

describe("persistence", () => {
  it.each([
    ["property", { kind: "property", topic: "Availability" }, "new_property_enquiry", 0],
    ["consultation", { kind: "consultation", propertyId: "", topic: "Buying" }, "new_consultation", 0],
    ["viewing", {}, "new_viewing_request", 1],
  ])("stores a %s submission and notifies", async (kind, patch, type, viewings) => {
    const { result, lead } = await saved(patch);
    expect(result.reference).toMatch(/^UNE-[0-9A-F]{10}$/);
    expect(lead).toMatchObject({ kind, status: "new", phone: "+85512345678", preferred_contact: "telegram" });
    expect(lead.consented_at).toBeTruthy();
    expect(lead.created_at).toBeTruthy();
    // One viewing per lead, so PostgREST returns an object rather than a list.
    expect([lead.viewing_requests].flat().filter(Boolean)).toHaveLength(viewings);
    if (viewings) expect([lead.viewing_requests].flat()[0]).toMatchObject({ status: "pending", preferred_date: date, preferred_time: "14:30:00" });
    expect(lead.notification_logs).toEqual([expect.objectContaining({ notification_type: type, status: "sent", attempt_count: 1, error: null })]);
    expect(received).toHaveLength(1);
    expect(received[0]).toContain(result.reference);
    for (const secret of [NAME, "345678", "visitor@", "PRIVATE-NOTE"]) expect(received[0]).not.toContain(secret);
  });
});

describe("rejections store nothing", () => {
  it.each([
    ["missing consent", { consent: false }, "invalid"],
    ["bad phone", { phone: "123" }, "invalid"],
    ["past date", { date: "2020-01-01" }, "invalid"],
    ["unknown property", { propertyId: "UN-9999" }, "unavailable"],
    ["unavailable home viewing", { propertyId: "UN-2048" }, "unavailable"],
    ["wrong code", { accessCode: "nope-nope-nope-nope" }, "invalid"],
    ["honeypot", { website: "http://spam.example" }, "error"],
    ["no code (demo)", { accessCode: "" }, "demo"],
  ])("%s", async (_, patch, status) => {
    const before = await countLeads();
    expect((await submit(patch)).status).toBe(status);
    expect(await countLeads()).toBe(before);
    expect(received).toEqual([]);
  });

  it("never touches the private database in demo mode", async () => {
    const database = () => { throw new Error("must not be used"); };
    expect((await submit({ accessCode: "" }, deps({ database }))).status).toBe("demo");
  });
  it("stores nothing when no access code is configured", async () => {
    expect((await submit({}, deps({ accessCode: "" }))).status).toBe("invalid");
  });
  it("is enforced by the database too, as one transaction", async () => {
    const before = await countLeads();
    const base = { p_full_name: NAME, p_phone: "+85512345678", p_preferred_contact: "phone" };
    const past = await db.rpc("submit_enquiry", { ...base, p_submission_key: randomUUID(), p_kind: "viewing", p_property_id: "UN-1042", p_preferred_date: "2020-01-01", p_preferred_time: "10:00" });
    expect(past.error?.code).toBe("UN002");
    const draft = await db.rpc("submit_enquiry", { ...base, p_submission_key: randomUUID(), p_kind: "property", p_property_id: "UN-9999" });
    expect(draft.error?.code).toBe("UN001");
    // The viewing insert fails after the lead insert, so the lead must be rolled back.
    const broken = await db.rpc("submit_enquiry", { ...base, p_submission_key: randomUUID(), p_kind: "viewing", p_property_id: "UN-1042", p_preferred_date: date, p_preferred_time: "10:00", p_phone: "bad" });
    expect(broken.error).toBeTruthy();
    expect(await countLeads()).toBe(before);
  });
  it("reports failure, not success, when the database cannot be reached", async () => {
    const { createDatabaseClient } = await import("@/lib/supabase/client");
    expect((await submit({}, deps({ database: () => createDatabaseClient("http://127.0.0.1:1", "x") }))).status).toBe("error");
  });
});

describe("duplicates and rate limits", () => {
  it("creates one record and one alert for concurrent repeats", async () => {
    const input = form();
    const before = await countLeads();
    const results = await Promise.all([1, 2, 3, 4].map(() => submitEnquiry(input, deps())));
    expect(new Set(results.map((r) => (r.status === "saved" ? r.reference : r.status))).size).toBe(1);
    expect(results[0].status).toBe("saved");
    expect(await countLeads()).toBe(before + 1);
    expect(received).toHaveLength(1);
  });
  it("limits a visitor's submissions", async () => {
    const same = deps({ limit: 2 });
    await db.from("rate_limits").delete().neq("bucket", "");
    expect((await submit({}, same)).status).toBe("saved");
    expect((await submit({}, same)).status).toBe("saved");
    expect((await submit({}, same)).status).toBe("limited");
    expect((await submit({}, deps({ limit: 2 }))).status).toBe("saved");
  });
  it("limits guesses at the access code", async () => {
    const same = deps();
    const statuses = [];
    for (let i = 0; i < 7; i++) statuses.push((await submit({ accessCode: `guess-number-${i}-xxxx` }, same)).status);
    expect(statuses.slice(-2)).toEqual(["limited", "limited"]);
  });
});

describe("notification failure and retry", () => {
  it("keeps the enquiry, records the failure, then retries exactly once", async () => {
    reply = "fail";
    const { lead } = await saved();
    const id = lead.notification_logs[0].id;
    expect(await notification(id)).toMatchObject({ status: "failed", attempt_count: 1, error: "HTTP 500: Internal Server Error" });
    expect((await notification(id)).attempted_at).toBeTruthy();

    reply = "ok";
    received = [];
    expect(await deliverNotification(db, id, telegram)).toBe("sent");
    expect(await deliverNotification(db, id, telegram)).toBe("skipped");
    expect(received).toHaveLength(1);
    expect(await notification(id)).toMatchObject({ status: "sent", attempt_count: 2, error: null });
  });
  it("sends once while another send is in flight, and stops after the attempt limit", async () => {
    reply = "fail";
    const { lead } = await saved();
    const id = lead.notification_logs[0].id;
    received = [];
    delayMs = 300;
    const outcomes = await Promise.all([deliverNotification(db, id, telegram), deliverNotification(db, id, telegram)]);
    expect(outcomes.sort()).toEqual(["failed", "skipped"]);
    expect(received).toHaveLength(1);
    delayMs = 0;
    for (let i = 0; i < MAX_ATTEMPTS + 2; i++) await deliverNotification(db, id, telegram);
    expect((await notification(id)).attempt_count).toBe(MAX_ATTEMPTS);
  });
  it("leaves notifications pending while Telegram is off, for the batch retry", async () => {
    const { lead } = await saved({}, deps({ telegram: { ...telegram, enabled: false } }));
    const id = lead.notification_logs[0].id;
    expect(await notification(id)).toMatchObject({ status: "pending", attempt_count: 0 });
    // The batch ignores records younger than 30 seconds.
    await db.from("notification_logs").update({ created_at: new Date(Date.now() - 60_000).toISOString() }).eq("id", id);
    expect((await retryNotifications(db, telegram, 50)).sent).toBeGreaterThanOrEqual(1);
    expect((await notification(id)).status).toBe("sent");
  });
});

describe("access control", () => {
  it("gives anonymous visitors no way to call the functions or read records", async () => {
    const calls = await Promise.all([
      anon.rpc("submit_enquiry", { p_submission_key: randomUUID(), p_kind: "consultation", p_full_name: "x", p_phone: "+85512345678", p_preferred_contact: "phone" }),
      anon.rpc("claim_notification", { p_id: randomUUID() }),
      anon.rpc("hit_rate_limit", { p_bucket: "x", p_limit: 1, p_window_seconds: 60 }),
      anon.rpc("purge_expired_enquiries"),
      anon.from("leads").select("*"),
      anon.from("viewing_requests").update({ status: "confirmed" }).neq("id", randomUUID()),
      anon.from("notification_logs").delete().neq("id", randomUUID()),
      anon.from("rate_limits").select("*"),
    ]);
    expect(calls.map((c) => c.error?.code)).toEqual(Array(calls.length).fill("42501"));
  });
  it("purges enquiries older than 30 days, with their related rows", async () => {
    const { lead } = await saved();
    await db.from("leads").update({ created_at: new Date(Date.now() - 31 * 86_400_000).toISOString() }).eq("id", lead.id);
    expect((await db.rpc("purge_expired_enquiries")).error).toBeNull();
    expect((await db.from("leads").select("id").eq("id", lead.id)).data).toEqual([]);
    expect((await db.from("viewing_requests").select("id").eq("lead_id", lead.id)).data).toEqual([]);
  });
});
