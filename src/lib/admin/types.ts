/** Shapes shared by the real dashboard (database) and the public demo (fictional data). */
import type { Availability, ListingStatus, Location, PropertyType } from "@/types/property";

export const LEAD_STAGES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "viewing_scheduled", label: "Viewing Scheduled" },
  { value: "negotiating", label: "Negotiating" },
  { value: "closed", label: "Closed" },
  { value: "lost", label: "Lost" },
] as const;

export type LeadStage = (typeof LEAD_STAGES)[number]["value"];
export type LeadKind = "property" | "consultation" | "viewing";
export type ViewingStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type Publication = "draft" | "published" | "archived";
export type Delivery = "pending" | "sent" | "failed";

export const stageLabel = (value: LeadStage) => LEAD_STAGES.find((s) => s.value === value)!.label;

export interface Agent {
  id: string;
  name: string;
  active: boolean;
}

export interface AdminProperty {
  id: string;
  slug: string;
  title: string;
  district: string;
  location: Location;
  type: PropertyType;
  purpose: ListingStatus;
  price: number;
  bedrooms: number;
  bathrooms: number;
  area: number;
  availability: Availability;
  publication: Publication;
  featured: boolean;
  listedOn: string;
  updatedAt: string;
  cover: string | null;
}

export interface AdminLead {
  id: string;
  reference: string;
  name: string;
  phone: string;
  email: string | null;
  preferredContact: string;
  kind: LeadKind;
  topic: string | null;
  message: string | null;
  status: LeadStage;
  createdAt: string;
  updatedAt: string;
  propertyId: string | null;
  agentId: string | null;
}

export interface AdminViewing {
  id: string;
  leadId: string;
  propertyId: string;
  status: ViewingStatus;
  preferredDate: string;
  preferredTime: string;
  /** Set once confirmed; may differ from what the customer asked for. */
  scheduledDate: string | null;
  scheduledTime: string | null;
  agentId: string | null;
  notes: string | null;
  createdAt: string;
}

export interface AdminNotification {
  id: string;
  leadId: string | null;
  type: string;
  status: Delivery;
  attempts: number;
  attemptedAt: string | null;
  error: string | null;
  createdAt: string;
}

export interface LeadEvent {
  id: string;
  type: "created" | "status" | "assigned" | "note" | "contact" | "appointment";
  body: string;
  actorId: string | null;
  createdAt: string;
}

export interface Dataset {
  properties: AdminProperty[];
  leads: AdminLead[];
  viewings: AdminViewing[];
  notifications: AdminNotification[];
  agents: Agent[];
}
