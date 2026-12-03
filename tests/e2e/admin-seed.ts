/** Fictional enquiries for dashboard browser tests, made through the real submission function. */
import { randomUUID } from "node:crypto";
import { database } from "./admin-helpers";

export async function createLead(name: string, kind: "property" | "consultation" | "viewing" = "property", daysAhead = 5) {
  const db = database();
  const date = new Date(Date.now() + daysAhead * 86_400_000).toISOString().slice(0, 10);
  const result = await db.rpc("submit_enquiry", {
    p_submission_key: randomUUID(), p_kind: kind, p_full_name: name, p_phone: "+85512345678", p_preferred_contact: "phone",
    ...(kind === "consultation" ? {} : { p_property_id: "UN-1042" }),
    ...(kind === "viewing" ? { p_preferred_date: date, p_preferred_time: "10:00" } : {}),
  });
  if (result.error) throw result.error;
  const lead = await db.from("leads").select("id, reference").eq("full_name", name).single();
  return lead.data as { id: string; reference: string };
}

export const removeLeads = (prefix: string) => database().from("leads").delete().like("full_name", `${prefix}%`);
