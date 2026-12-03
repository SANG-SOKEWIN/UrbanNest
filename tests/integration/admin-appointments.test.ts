/** Appointment rules enforced by the database. */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, nowInPhnomPenh } from "@/lib/enquiries/validation";
import { createAdmin } from "../../scripts/admin";
import { anonClient, serviceClient } from "./helpers";

const service = serviceClient();
const anon = anonClient();
const admin = anonClient();
const email = `appt-${randomUUID()}@urbannest.example`;
const password = randomUUID();
const NAME = `Appt Integration ${randomUUID().slice(0, 8)}`;
const day = addDays(nowInPhnomPenh().date, 20);
let userId = "";
let agentId = "";

async function request(property = "UN-1042") {
  const name = `${NAME} ${randomUUID().slice(0, 4)}`;
  const made = await service.rpc("submit_enquiry", { p_submission_key: randomUUID(), p_kind: "viewing", p_full_name: name, p_phone: "+85512345678", p_preferred_contact: "phone", p_property_id: property, p_preferred_date: day, p_preferred_time: "10:00" });
  if (made.error) throw made.error;
  const lead = (await service.from("leads").select("id, viewing_requests(id)").eq("full_name", name).single()).data!;
  return { lead: lead.id, viewing: [lead.viewing_requests].flat()[0]!.id };
}
const change = (id: string, patch: object) => admin.from("viewing_requests").update(patch).eq("id", id);
const confirm = (id: string, time = "10:00", extra: object = {}) => change(id, { status: "confirmed", scheduled_date: day, scheduled_time: time, ...extra });

beforeAll(async () => {
  userId = await createAdmin(service, { email, name: "Appointment Admin", password });
  await admin.auth.signInWithPassword({ email, password });
  agentId = (await admin.rpc("current_agent_id")).data!;
});
afterAll(async () => {
  await service.from("leads").delete().like("full_name", `${NAME}%`);
  await service.from("agent_profiles").delete().eq("email", email);
  await service.auth.admin.deleteUser(userId);
});

describe("appointments", () => {
  it("confirming moves the lead to Viewing Scheduled and records it", async () => {
    const a = await request();
    expect((await confirm(a.viewing)).error).toBeNull();
    expect((await service.from("leads").select("status").eq("id", a.lead).single()).data?.status).toBe("viewing_scheduled");
    const events = (await admin.from("lead_events").select("body").eq("lead_id", a.lead)).data!.map((e) => e.body);
    expect(events).toContain(`Viewing confirmed for ${day} 10:00`);
    await change(a.viewing, { status: "cancelled" });
  });

  it("refuses overlaps for one property or one agent, but allows back-to-back", async () => {
    const [a, b, c, d] = [await request(), await request(), await request("UN-4011"), await request("UN-2014")];
    expect((await confirm(a.viewing, "11:00", { agent_id: agentId })).error).toBeNull();
    expect((await confirm(b.viewing, "11:30")).error?.code).toBe("23P01");
    expect((await confirm(c.viewing, "11:00", { agent_id: agentId })).error?.code).toBe("23P01");
    expect((await confirm(d.viewing, "11:00")).error).toBeNull();
    expect((await confirm(b.viewing, "12:00")).error).toBeNull();
    for (const x of [a, b, d]) await change(x.viewing, { status: "cancelled" });
  });

  it("refuses past or out-of-hours times and invalid moves", async () => {
    const a = await request();
    expect((await change(a.viewing, { status: "confirmed", scheduled_date: "2020-01-01", scheduled_time: "10:00" })).error?.code).toBe("UN002");
    expect((await confirm(a.viewing, "20:00")).error?.code).toBe("UN002");
    expect((await change(a.viewing, { status: "completed" })).error?.code).toBe("UN003");
    await confirm(a.viewing, "09:00");
    expect((await change(a.viewing, { status: "completed" })).error?.code, "not started yet").toBe("UN003");
    expect((await change(a.viewing, { status: "pending" })).error?.code).toBe("UN003");
    await change(a.viewing, { status: "cancelled" });
    expect((await confirm(a.viewing)).error?.code).toBe("UN003");
  });

  it("is closed to anonymous visitors", async () => {
    const a = await request();
    expect((await anon.from("viewing_requests").update({ status: "confirmed" }).eq("id", a.viewing)).error?.code).toBe("42501");
  });
});
