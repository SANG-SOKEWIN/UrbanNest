import type { Admin } from "@/lib/admin/auth";
import type { LeadEvent } from "@/lib/admin/types";

export async function loadEvents({ db }: Admin, leadId: string): Promise<LeadEvent[]> {
  const { data, error } = await db.from("lead_events").select("*").eq("lead_id", leadId).order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load history (${error.code})`);
  return data.map((e) => ({ id: e.id, type: e.type as LeadEvent["type"], body: e.body, actorId: e.actor_id, createdAt: e.created_at }));
}
