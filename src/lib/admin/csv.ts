/** CSV that spreadsheet programs cannot be tricked into executing. */
import { filterLeads, filterViewings, slotOf, type Params } from "@/lib/admin/filters";
import { stageLabel, type Dataset } from "@/lib/admin/types";
import { KIND_LABEL } from "@/lib/enquiries/validation";

export function cell(value: string | number | null | undefined) {
  let text = String(value ?? "");
  // A leading = + - @ tab or return can be read as a formula; an apostrophe makes it text.
  if (/^[\s]*[=+\-@]/.test(text) || /^[\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export const toCsv = (rows: (string | number | null | undefined)[][]) => `﻿${rows.map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;

/** Free-text messages and internal notes are left out: exports travel further than the dashboard. */
export function leadRows(data: Dataset, params: Params) {
  const property = new Map(data.properties.map((p) => [p.id, p.title]));
  const agent = new Map(data.agents.map((a) => [a.id, a.name]));
  return [
    ["Reference", "Name", "Phone", "Email", "Preferred contact", "Type", "Property", "Stage", "Agent", "Submitted (UTC)", "Updated (UTC)"],
    ...filterLeads(data, params).map((l) => [
      l.reference, l.name, l.phone, l.email, l.preferredContact, KIND_LABEL[l.kind], property.get(l.propertyId ?? ""),
      stageLabel(l.status), agent.get(l.agentId ?? ""), l.createdAt, l.updatedAt,
    ]),
  ];
}

export function appointmentRows(data: Dataset, params: Params) {
  const property = new Map(data.properties.map((p) => [p.id, p.title]));
  const agent = new Map(data.agents.map((a) => [a.id, a.name]));
  const lead = new Map(data.leads.map((l) => [l.id, l]));
  return [
    ["Reference", "Customer", "Phone", "Property", "Status", "Date (Cambodia)", "Time (Cambodia)", "Requested date", "Requested time", "Agent"],
    ...filterViewings(data, params).map((v) => [
      lead.get(v.leadId)?.reference, lead.get(v.leadId)?.name, lead.get(v.leadId)?.phone, property.get(v.propertyId), v.status,
      slotOf(v).date, slotOf(v).time, v.preferredDate, v.preferredTime, agent.get(v.agentId ?? ""),
    ]),
  ];
}
