/** Every dashboard number, as pure functions. Definitions are shown in the interface too. */
import { LEAD_STAGES, type Dataset, type LeadKind } from "@/lib/admin/types";
import { addDays, nowInPhnomPenh } from "@/lib/enquiries/validation";
import { LOCATIONS, PROPERTY_TYPES } from "@/types/property";

/** The Cambodia calendar date of a timestamp. */
export const localDate = (iso: string) => nowInPhnomPenh(new Date(iso)).date;

export interface Range {
  from: string;
  to: string;
}

export interface Point {
  label: string;
  value: number;
}

export const METRIC_DEFINITIONS = {
  range: "Leads are selected by the Cambodia date they were submitted. Viewings and notifications are those belonging to the selected leads.",
  viewingRate: "Selected leads that have a viewing request, divided by all selected leads.",
  closedRate: "Selected leads currently at stage Closed, divided by all selected leads.",
  deliveryRate: "Notifications marked sent, divided by notifications marked sent or failed. Pending ones are not counted.",
  mostRequested: "Properties with the most selected leads (enquiries and viewing requests).",
};

/** Null when there is nothing to divide by, shown as "no data" rather than 0%. */
export const ratio = (part: number, whole: number) => (whole === 0 ? null : part / whole);
export const percent = (value: number | null) => (value === null ? "No data" : `${Math.round(value * 100)}%`);

export function inRange(data: Dataset, range: Range): Dataset {
  const leads = data.leads.filter((l) => {
    const date = localDate(l.createdAt);
    return date >= range.from && date <= range.to;
  });
  const ids = new Set(leads.map((l) => l.id));
  return {
    ...data,
    leads,
    viewings: data.viewings.filter((v) => ids.has(v.leadId)),
    notifications: data.notifications.filter((n) => n.leadId && ids.has(n.leadId)),
  };
}

/** One point per day, including days with none; ranges over 62 days are grouped by month. */
export function perDay(timestamps: string[], range: Range): Point[] {
  const dates = timestamps.map(localDate);
  const days: string[] = [];
  for (let day = range.from; day <= range.to && days.length < 1100; day = addDays(day, 1)) days.push(day);
  const monthly = days.length > 62;
  const key = (date: string) => (monthly ? date.slice(0, 7) : date.slice(5));
  const counts = new Map<string, number>(days.map((d) => [key(d), 0]));
  for (const date of dates) if (date >= range.from && date <= range.to) counts.set(key(date), (counts.get(key(date)) ?? 0) + 1);
  return [...counts].map(([label, value]) => ({ label, value }));
}

function count<T>(labels: [T, string][], values: T[]): Point[] {
  return labels.map(([value, label]) => ({ label, value: values.filter((v) => v === value).length }));
}

export const KIND_NAMES: [LeadKind, string][] = [["property", "Property enquiry"], ["consultation", "Consultation"], ["viewing", "Viewing request"]];
const same = <T extends string>(list: readonly T[]) => list.map((v) => [v, v] as [T, string]);

export function summary(data: Dataset) {
  const sent = data.notifications.filter((n) => n.status === "sent").length;
  const failed = data.notifications.filter((n) => n.status === "failed").length;
  return {
    properties: data.properties.length,
    published: data.properties.filter((p) => p.publication === "published").length,
    leads: data.leads.length,
    newLeads: data.leads.filter((l) => l.status === "new").length,
    closedLeads: data.leads.filter((l) => l.status === "closed").length,
    pendingViewings: data.viewings.filter((v) => v.status === "pending").length,
    confirmedViewings: data.viewings.filter((v) => v.status === "confirmed").length,
    sent,
    failed,
    viewingRate: ratio(new Set(data.viewings.map((v) => v.leadId)).size, data.leads.length),
    closedRate: ratio(data.leads.filter((l) => l.status === "closed").length, data.leads.length),
    deliveryRate: ratio(sent, sent + failed),
  };
}

export function distributions(data: Dataset) {
  const property = new Map(data.properties.map((p) => [p.id, p]));
  const linked = data.leads.flatMap((l) => (l.propertyId ? property.get(l.propertyId) ?? [] : []));
  const requested = new Map<string, number>();
  for (const p of linked) requested.set(p.title, (requested.get(p.title) ?? 0) + 1);

  return {
    byType: count(same(PROPERTY_TYPES), linked.map((p) => p.type)),
    byLocation: count(same(LOCATIONS), linked.map((p) => p.location)),
    byKind: count(KIND_NAMES, data.leads.map((l) => l.kind)),
    byStage: count(LEAD_STAGES.map((s) => [s.value, s.label] as [string, string]), data.leads.map((l) => l.status)),
    inventory: count(same(LOCATIONS), data.properties.map((p) => p.location)),
    mostRequested: [...requested].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label)).slice(0, 5),
  };
}
