/** Analytics definitions, filtering and CSV safety, on small hand-built data. */
import { describe, expect, it } from "vitest";
import { cell, leadRows, toCsv } from "@/lib/admin/csv";
import { filterLeads, paginate } from "@/lib/admin/filters";
import { distributions, inRange, percent, perDay, ratio, summary } from "@/lib/admin/metrics";
import type { AdminLead, Dataset } from "@/lib/admin/types";

const lead = (id: string, patch: Partial<AdminLead> = {}): AdminLead => ({
  id, reference: `UNE-${id}`, name: `Person ${id}`, phone: "+85512345678", email: null, preferredContact: "phone", kind: "property",
  topic: null, message: "secret message", status: "new", createdAt: "2026-12-10T03:00:00Z", updatedAt: "2026-12-10T03:00:00Z", propertyId: "UN-1", agentId: null, ...patch,
});
const data: Dataset = {
  agents: [],
  properties: [{ id: "UN-1", slug: "a", title: "Alpha", district: "D", location: "Kampot", type: "Villa", purpose: "sale", price: 1, bedrooms: 1, bathrooms: 1, area: 1, availability: "available", publication: "published", featured: false, listedOn: "2026-01-01", updatedAt: "2026-01-01", cover: null }],
  leads: [lead("1", { status: "closed" }), lead("2", { kind: "viewing" }), lead("3", { kind: "consultation", propertyId: null }), lead("4", { createdAt: "2026-11-01T00:00:00Z" })],
  viewings: [{ id: "v", leadId: "2", propertyId: "UN-1", status: "pending", preferredDate: "2026-12-20", preferredTime: "10:00", scheduledDate: null, scheduledTime: null, agentId: null, notes: null, createdAt: "2026-12-10T03:00:00Z" }],
  notifications: ["sent", "sent", "failed", "pending"].map((status, i) => ({ id: `n${i}`, leadId: String(i + 1), type: "new_consultation", status: status as "sent", attempts: 1, attemptedAt: null, error: null, createdAt: "2026-12-10T03:00:00Z" })),
};

describe("metrics", () => {
  it("handles empty data without dividing by zero", () => {
    const empty = { agents: [], properties: [], leads: [], viewings: [], notifications: [] };
    expect(summary(empty)).toMatchObject({ leads: 0, viewingRate: null, closedRate: null, deliveryRate: null });
    expect(ratio(0, 0)).toBeNull();
    expect(percent(null)).toBe("No data");
    expect(distributions(empty).mostRequested).toEqual([]);
  });
  it("selects by Cambodia date and applies the stated definitions", () => {
    const selected = inRange(data, { from: "2026-12-01", to: "2026-12-31" });
    expect(selected.leads.map((l) => l.id)).toEqual(["1", "2", "3"]);
    expect(summary(selected)).toMatchObject({ leads: 3, viewingRate: 1 / 3, closedRate: 1 / 3, sent: 2, failed: 1, deliveryRate: 2 / 3 });
    const d = distributions(selected);
    expect(d.byLocation.find((p) => p.label === "Kampot")?.value).toBe(2);
    expect(d.byKind.map((p) => p.value)).toEqual([1, 1, 1]);
    expect(d.mostRequested).toEqual([{ label: "Alpha", value: 2 }]);
  });
  it("counts days, including empty ones, across the UTC boundary", () => {
    expect(perDay(["2026-12-09T18:00:00Z"], { from: "2026-12-09", to: "2026-12-11" })).toEqual([
      { label: "12-09", value: 0 }, { label: "12-10", value: 1 }, { label: "12-11", value: 0 },
    ]);
    expect(perDay([], { from: "2026-01-01", to: "2026-06-30" })).toHaveLength(6);
  });
});

describe("filters and paging", () => {
  it("combines filters", () => {
    expect(filterLeads(data, { status: "new", kind: "viewing", q: "alpha" }).map((l) => l.id)).toEqual(["2"]);
    expect(filterLeads(data, { from: "2026-12-01", agent: "none" })).toHaveLength(3);
  });
  it("clamps page numbers", () => {
    expect(paginate([1, 2, 3], "9", 2)).toMatchObject({ rows: [3], page: 2, pages: 2 });
    expect(paginate([], "-1")).toMatchObject({ rows: [], page: 1, pages: 1 });
  });
});

describe("CSV export", () => {
  it.each(["=1+1", "+85512345678", "-2", "@SUM(A1)", "  =cmd", "\t=1"])("neutralises %j", (value) => expect(cell(value).startsWith(`"'`)).toBe(true));
  it("escapes quotes, commas and line breaks", () => expect(toCsv([['a"b,c\nd', null]])).toBe('﻿"a""b,c\nd",""\r\n'));
  it("respects filters and omits messages", () => {
    const csv = toCsv(leadRows(data, { status: "closed" }));
    expect(csv.trim().split("\r\n")).toHaveLength(2);
    expect(csv).not.toContain("secret message");
  });
});
