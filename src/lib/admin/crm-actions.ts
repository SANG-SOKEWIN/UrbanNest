"use server";

/** CRM changes. Each action authorises again; the database enforces the same rules. */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { LEAD_STAGES } from "@/lib/admin/types";

const uuid = (value: FormDataEntryValue | null) => {
  const text = String(value ?? "");
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text) ? text : null;
};
const text = (form: FormData, name: string, max: number) => String(form.get(name) ?? "").replace(/[^\P{Cc}\n]/gu, "").trim().slice(0, max);

function done(error: { code: string } | null, what: string) {
  if (error) throw new Error(`${what} failed (${error.code})`);
  revalidatePath("/admin", "layout");
}

export async function setStage(form: FormData) {
  const { db } = await requireAdmin();
  const id = uuid(form.get("leadId"));
  const stage = LEAD_STAGES.find((s) => s.value === form.get("stage"))?.value;
  if (!id || !stage) return;
  const { error } = await db.from("leads").update({ status: stage }).eq("id", id);
  done(error, "stage change");
}

export async function assignLead(form: FormData) {
  const { db } = await requireAdmin();
  const id = uuid(form.get("leadId"));
  if (!id) return;
  const { error } = await db.from("leads").update({ assigned_agent_id: uuid(form.get("agentId")) }).eq("id", id);
  done(error, "assignment");
}

/** Internal notes and contact history. Entries cannot be edited or removed. */
export async function addEntry(form: FormData) {
  const { db, agentId } = await requireAdmin();
  const id = uuid(form.get("leadId"));
  const type = form.get("type") === "contact" ? "contact" : "note";
  const body = text(form, "body", 1900);
  if (!id || !body) return;
  const method = ["Phone", "Telegram", "Email", "In person"].find((m) => m === form.get("method"));
  const { error } = await db.from("lead_events").insert({ lead_id: id, type, actor_id: agentId, body: type === "contact" && method ? `${method}: ${body}` : body });
  done(error, "adding the entry");
}

export async function addAgent(form: FormData) {
  const { db } = await requireAdmin();
  const name = text(form, "name", 120);
  const email = text(form, "email", 254).toLowerCase();
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect("/admin/settings?error=invalid");
  const { error } = await db.from("agent_profiles").insert({ full_name: name, email });
  if (error?.code === "23505") redirect("/admin/settings?error=duplicate");
  done(error, "adding the agent");
}

export async function setAgentActive(form: FormData) {
  const admin = await requireAdmin();
  const id = uuid(form.get("agentId"));
  if (!id || id === admin.agentId) return; // nobody can lock themselves out
  const { error } = await admin.db.from("agent_profiles").update({ is_active: form.get("active") === "true" }).eq("id", id);
  done(error, "updating the agent");
}
