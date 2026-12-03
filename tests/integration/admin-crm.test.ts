/** Lead history and privacy, through an administrator's own session. */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAdmin } from "../../scripts/admin";
import { anonClient, serviceClient } from "./helpers";

const service = serviceClient();
const anon = anonClient();
const admin = anonClient();
const email = `crm-${randomUUID()}@urbannest.example`;
const password = randomUUID();
const NAME = `CRM Integration ${randomUUID().slice(0, 8)}`;
let userId = "";
let agentId = "";
let leadId = "";

beforeAll(async () => {
  userId = await createAdmin(service, { email, name: "CRM Admin", password });
  await admin.auth.signInWithPassword({ email, password });
  agentId = (await admin.rpc("current_agent_id")).data!;
  const made = await service.rpc("submit_enquiry", { p_submission_key: randomUUID(), p_kind: "consultation", p_full_name: NAME, p_phone: "+85512345678", p_preferred_contact: "phone" });
  if (made.error) throw made.error;
  leadId = (await service.from("leads").select("id").eq("full_name", NAME).single()).data!.id;
});
afterAll(async () => {
  await service.from("leads").delete().eq("id", leadId);
  await service.from("agent_profiles").delete().eq("email", email);
  await service.auth.admin.deleteUser(userId);
});

const history = async () => (await admin.from("lead_events").select("type, body, actor_id").eq("lead_id", leadId).order("created_at")).data!;

describe("lead history", () => {
  it("records creation, stage and assignment automatically, with the actor", async () => {
    await admin.from("leads").update({ status: "lost" }).eq("id", leadId);
    await admin.from("leads").update({ assigned_agent_id: agentId }).eq("id", leadId);
    await admin.from("leads").update({ status: "lost" }).eq("id", leadId); // unchanged: no entry
    expect(await history()).toEqual([
      { type: "created", body: "Enquiry received", actor_id: null },
      { type: "status", body: "Stage changed from new to lost", actor_id: agentId },
      { type: "assigned", body: "Assigned to CRM Admin", actor_id: agentId },
    ]);
  });
  it("cannot be forged, edited or removed", async () => {
    expect((await admin.from("lead_events").insert({ lead_id: leadId, type: "status", body: "fake", actor_id: agentId })).error?.code).toBe("42501");
    expect((await admin.from("lead_events").insert({ lead_id: leadId, type: "note", body: "as someone else", actor_id: null })).error?.code).toBe("42501");
    expect((await admin.from("lead_events").update({ body: "edited" }).eq("lead_id", leadId)).error?.code).toBe("42501");
    expect((await admin.from("lead_events").delete().eq("lead_id", leadId)).error?.code).toBe("42501");
  });
  it("is invisible to visitors and ordinary users", async () => {
    expect((await anon.from("lead_events").select("*")).error?.code).toBe("42501");
    const userEmail = `plain-${randomUUID()}@urbannest.example`;
    const user = await service.auth.admin.createUser({ email: userEmail, password, email_confirm: true });
    const client = anonClient();
    await client.auth.signInWithPassword({ email: userEmail, password });
    expect((await client.from("lead_events").select("*")).data).toEqual([]);
    expect((await client.from("leads").select("*")).data).toEqual([]);
    expect((await client.from("leads").update({ status: "closed" }).eq("id", leadId).select()).data).toEqual([]);
    await service.auth.admin.deleteUser(user.data.user!.id);
  });
});
