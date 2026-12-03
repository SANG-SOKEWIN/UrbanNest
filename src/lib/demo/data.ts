/**
 * Entirely fictional records for the public demo dashboard. This module has no database
 * access; a test fails if the demo pages ever import any.
 */
import { properties } from "@scripts/data/properties";
import type { AdminLead, AdminViewing, Dataset, LeadEvent, LeadStage } from "@/lib/admin/types";
import { addDays, nowInPhnomPenh, TIME_SLOTS } from "@/lib/enquiries/validation";

const people = [
  "Sample Buyer Anh", "Sample Renter Bopha", "Sample Buyer Chan", "Sample Renter Dara", "Sample Owner Elena", "Sample Buyer Farid",
  "Sample Renter Grace", "Sample Buyer Hiro", "Sample Renter Ines", "Sample Buyer Jonas", "Sample Owner Kanha", "Sample Buyer Lina",
  "Sample Renter Marco", "Sample Buyer Nary", "Sample Renter Omar", "Sample Buyer Pisey", "Sample Renter Quinn", "Sample Buyer Rithy",
  "Sample Owner Sophea", "Sample Buyer Tomas", "Sample Renter Uma", "Sample Buyer Vanna", "Sample Renter Wei", "Sample Buyer Yuki",
];
const stages: LeadStage[] = ["new", "new", "contacted", "contacted", "viewing_scheduled", "negotiating", "closed", "lost"];
const agents = [{ id: "agent-a", name: "Demo Agent A", active: true }, { id: "agent-b", name: "Demo Agent B", active: true }];

export function demoData(now = new Date()): Dataset {
  const today = nowInPhnomPenh(now).date;
  const stamp = (daysAgo: number, hour: number) => `${addDays(today, -daysAgo)}T${String(hour).padStart(2, "0")}:00:00Z`;

  const leads: AdminLead[] = people.map((name, i) => {
    const kind = i % 3 === 0 ? "viewing" : i % 5 === 4 ? "consultation" : "property";
    const created = stamp((i * 5) % 29, 2 + (i % 8));
    return {
      id: `demo-${i + 1}`, reference: `DEMO-${String(i + 1).padStart(4, "0")}`, name, phone: "+85500000000",
      email: i % 2 ? `sample${i}@urbannest.example` : null, preferredContact: i % 2 ? "email" : "phone", kind,
      topic: kind === "viewing" ? null : kind === "consultation" ? "Buying" : "Availability",
      message: "Fictional message for demonstration.", status: kind === "viewing" && stages[i % 8] === "new" ? "contacted" : stages[i % 8],
      createdAt: created, updatedAt: created, propertyId: kind === "consultation" ? null : properties[(i * 7) % properties.length].id,
      agentId: i % 4 === 3 ? null : agents[i % 2].id,
    };
  });

  const statuses = ["pending", "confirmed", "confirmed", "completed", "cancelled"] as const;
  const viewings: AdminViewing[] = leads.filter((l) => l.kind === "viewing").map((l, i) => {
    const status = statuses[i % statuses.length];
    const date = addDays(today, status === "completed" ? -2 - i : 2 + i);
    const time = TIME_SLOTS[(i * 3) % TIME_SLOTS.length];
    const scheduled = status === "confirmed" || status === "completed";
    return {
      id: `demo-viewing-${i}`, leadId: l.id, propertyId: l.propertyId!, status, preferredDate: date, preferredTime: time,
      scheduledDate: scheduled ? date : null, scheduledTime: scheduled ? time : null, agentId: l.agentId, notes: null, createdAt: l.createdAt,
    };
  });

  return {
    agents,
    properties: properties.map((p) => ({
      id: p.id, slug: p.slug, title: p.title, district: p.district, location: p.location, type: p.type, purpose: p.status, price: p.price,
      bedrooms: p.bedrooms, bathrooms: p.bathrooms, area: p.area, availability: p.availability, publication: "published" as const,
      featured: p.featured, listedOn: p.listedAt, updatedAt: p.listedAt, cover: p.cover.src,
    })),
    leads: [...leads].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    viewings,
    notifications: leads.map((l, i) => ({
      id: `${String(i).padStart(8, "0")}-demo`, leadId: l.id, type: l.kind === "viewing" ? "new_viewing_request" : l.kind === "property" ? "new_property_enquiry" : "new_consultation",
      status: i % 11 === 5 ? "failed" as const : "sent" as const, attempts: i % 11 === 5 ? 2 : 1, attemptedAt: l.createdAt,
      error: i % 11 === 5 ? "Timed out" : null, createdAt: l.createdAt,
    })),
  };
}

export const demoEvents = (lead: AdminLead): LeadEvent[] => [
  ...(lead.status === "new" ? [] : [{ id: "2", type: "contact" as const, body: "Phone: introductory call (fictional).", actorId: lead.agentId, createdAt: lead.createdAt }]),
  { id: "1", type: "created", body: "Enquiry received", actorId: null, createdAt: lead.createdAt },
];
