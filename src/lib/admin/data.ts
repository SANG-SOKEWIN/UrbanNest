/**
 * Reads for the authenticated dashboard, using the signed-in user's own session, so Row
 * Level Security applies. Up to 1000 rows per table (the API's limit).
 */
import type { Admin } from "@/lib/admin/auth";
import type { Dataset } from "@/lib/admin/types";
import type { Location } from "@/types/property";

function rows<T>(result: { data: T[] | null; error: { code: string } | null }, what: string) {
  if (result.error) throw new Error(`Could not load ${what} (${result.error.code})`);
  return result.data ?? [];
}

export async function loadDataset({ db }: Admin): Promise<Dataset> {
  const [properties, leads, viewings, notifications, agents] = await Promise.all([
    db.from("properties").select("*, images:property_images(path, position)").order("updated_at", { ascending: false }),
    db.from("leads").select("*").order("created_at", { ascending: false }),
    db.from("viewing_requests").select("*").order("preferred_date"),
    db.from("notification_logs").select("*").order("created_at", { ascending: false }),
    db.from("agent_profiles").select("id, full_name, is_active").order("full_name"),
  ]);

  return {
    properties: rows(properties, "properties").map((p) => ({
      id: p.id, slug: p.slug, title: p.title, district: p.district, location: p.location as Location, type: p.type,
      purpose: p.purpose, price: p.price ?? 0, bedrooms: p.bedrooms, bathrooms: p.bathrooms, area: p.area_sqm,
      availability: p.availability === "under_offer" ? "under-offer" : p.availability,
      publication: p.publication_status, featured: p.is_featured, listedOn: p.listed_on, updatedAt: p.updated_at,
      cover: p.images.find((i) => i.position === 0)?.path ?? null,
    })),
    leads: rows(leads, "leads").map((l) => ({
      id: l.id, reference: l.reference, name: l.full_name, phone: l.phone, email: l.email,
      preferredContact: l.preferred_contact, kind: l.kind, topic: l.topic, message: l.message, status: l.status,
      createdAt: l.created_at, updatedAt: l.updated_at, propertyId: l.property_id, agentId: l.assigned_agent_id,
    })),
    viewings: rows(viewings, "viewing requests").map((v) => ({
      id: v.id, leadId: v.lead_id, propertyId: v.property_id, status: v.status,
      preferredDate: v.preferred_date, preferredTime: v.preferred_time.slice(0, 5),
      scheduledDate: v.scheduled_date, scheduledTime: v.scheduled_time?.slice(0, 5) ?? null,
      agentId: v.agent_id, notes: v.notes, createdAt: v.created_at,
    })),
    notifications: rows(notifications, "notifications").map((n) => ({
      id: n.id, leadId: n.lead_id, type: n.notification_type, status: n.status, attempts: n.attempt_count,
      attemptedAt: n.attempted_at, error: n.error, createdAt: n.created_at,
    })),
    agents: rows(agents, "agents").map((a) => ({ id: a.id, name: a.full_name, active: a.is_active })),
  };
}
