/** Search, filter, sort and paging for dashboard lists. Shared with CSV export. */
import { localDate } from "@/lib/admin/metrics";
import type { AdminLead, AdminProperty, AdminViewing, Dataset } from "@/lib/admin/types";

export type Params = Record<string, string | undefined>;

/** Flattens Next's search parameters; repeated keys take the first value. */
export function toParams(raw: Record<string, string | string[] | undefined>): Params {
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, [v].flat()[0]?.slice(0, 100)]));
}

const matches = (query: string | undefined, ...fields: (string | null | undefined)[]) =>
  !query || fields.join(" ").toLowerCase().includes(query.trim().toLowerCase());
const is = (wanted: string | undefined, actual: string | null) => !wanted || actual === wanted;
const dated = (iso: string, p: Params) => {
  const date = localDate(iso);
  return (!p.from || date >= p.from) && (!p.to || date <= p.to);
};

export function filterProperties(list: AdminProperty[], p: Params) {
  const rows = list.filter(
    (x) => matches(p.q, x.title, x.district, x.id) && is(p.publication, x.publication) && is(p.location, x.location) && is(p.purpose, x.purpose),
  );
  if (p.sort === "title") rows.sort((a, b) => a.title.localeCompare(b.title));
  // Sale prices and monthly rents are not comparable, so they are grouped first.
  if (p.sort === "price") rows.sort((a, b) => a.purpose.localeCompare(b.purpose) * -1 || a.price - b.price);
  if (p.sort === "listed") rows.sort((a, b) => b.listedOn.localeCompare(a.listedOn));
  return rows;
}

export function filterLeads(data: Dataset, p: Params): AdminLead[] {
  const property = new Map(data.properties.map((x) => [x.id, x.title]));
  const rows = data.leads.filter(
    (l) =>
      matches(p.q, l.reference, l.name, l.phone, l.email, property.get(l.propertyId ?? "")) &&
      is(p.status, l.status) && is(p.kind, l.kind) &&
      (p.agent === "none" ? l.agentId === null : is(p.agent, l.agentId)) &&
      dated(l.createdAt, p),
  );
  const order: Record<string, (a: AdminLead, b: AdminLead) => number> = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
    updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return rows.sort(order[p.sort ?? ""] ?? order.newest);
}

/** The date an appointment is for: confirmed time if any, otherwise what was asked. */
export const slotOf = (v: AdminViewing) => ({ date: v.scheduledDate ?? v.preferredDate, time: v.scheduledTime ?? v.preferredTime });

export function filterViewings(data: Dataset, p: Params): AdminViewing[] {
  return data.viewings
    .filter((v) => {
      const { date } = slotOf(v);
      return is(p.status, v.status) && (p.agent === "none" ? v.agentId === null : is(p.agent, v.agentId)) && (!p.from || date >= p.from) && (!p.to || date <= p.to);
    })
    .sort((a, b) => `${slotOf(a).date}${slotOf(a).time}`.localeCompare(`${slotOf(b).date}${slotOf(b).time}`));
}

export function paginate<T>(rows: T[], page: string | undefined, size = 20) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, Math.trunc(Number(page)) || 1), pages);
  return { rows: rows.slice((current - 1) * size, current * size), page: current, pages, total: rows.length };
}

/** A query string without empty values. */
export function query(params: Params, patch: Params = {}) {
  const text = new URLSearchParams(Object.entries({ ...params, ...patch }).filter((e): e is [string, string] => Boolean(e[1]))).toString();
  return text ? `?${text}` : "";
}
