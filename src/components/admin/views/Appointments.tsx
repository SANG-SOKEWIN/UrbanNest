import Link from "next/link";
import type { Action } from "@/components/admin/controls";
import { Badge, button, Empty, input, link, PageHeader, primary } from "@/components/admin/ui";
import { DateFilter, Filter } from "@/components/admin/views/Leads";
import { filterViewings, query, slotOf, type Params } from "@/lib/admin/filters";
import type { AdminViewing, Dataset } from "@/lib/admin/types";
import { addDays, nowInPhnomPenh, TIME_SLOTS } from "@/lib/enquiries/validation";
import { formatDate } from "@/lib/format";

const PROBLEMS: Record<string, string> = {
  conflict: "That time overlaps another confirmed viewing for the same property or agent.",
  time: "Choose a future date and a time between 09:00 and 17:00.",
  state: "That change is not allowed for this appointment. A viewing can be completed only after it has started.",
  slot: "A confirmed viewing needs a date and time.",
};

interface Props {
  data: Dataset;
  base: string;
  params: Params;
  update?: Action;
  canExport?: boolean;
}

function Item({ viewing: v, data, base, update }: { viewing: AdminViewing } & Pick<Props, "data" | "base" | "update">) {
  const lead = data.leads.find((l) => l.id === v.leadId);
  const property = data.properties.find((p) => p.id === v.propertyId);
  const agent = data.agents.find((a) => a.id === v.agentId);
  const slot = slotOf(v);
  const open = v.status === "pending" || v.status === "confirmed";

  return (
    <li className="border border-line bg-white p-4 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-base font-semibold">{formatDate(slot.date)}, {slot.time}</p>
          <p>{property?.title} · <Link className={link} href={`${base}/leads/${v.leadId}`}>{lead?.name}</Link> <span className="text-stone">{lead?.reference}</span></p>
          <p className="text-stone">Asked for {formatDate(v.preferredDate)}, {v.preferredTime} · {agent?.name ?? "No agent"}</p>
          {v.notes && !update && <p className="mt-1">{v.notes}</p>}
        </div>
        <Badge value={v.status} />
      </div>
      {update && (
        <details className="mt-2">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-forest">Manage<span className="sr-only"> viewing for {lead?.name}</span></summary>
          <form action={update} className="grid gap-3 pt-2 sm:grid-cols-3">
            <input type="hidden" name="viewingId" value={v.id} />
            <label className="font-semibold">Date<input type="date" name="date" defaultValue={slot.date} className={`${input} mt-1`} disabled={!open} /></label>
            <label className="font-semibold">Time (Cambodia)
              <select name="time" defaultValue={slot.time} className={`${input} mt-1`} disabled={!open}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</select>
            </label>
            <label className="font-semibold">Agent
              <select name="agentId" defaultValue={v.agentId ?? ""} className={`${input} mt-1`}>
                <option value="">None</option>
                {data.agents.filter((a) => a.active || a.id === v.agentId).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </label>
            <label className="font-semibold sm:col-span-3">Internal notes<textarea name="notes" rows={2} maxLength={4000} defaultValue={v.notes ?? ""} className={`${input} mt-1 py-2`} /></label>
            <div className="flex flex-wrap gap-2 sm:col-span-3">
              {open && <button type="submit" name="intent" value="confirm" className={primary}>{v.status === "confirmed" ? "Reschedule" : "Confirm"}</button>}
              <button type="submit" name="intent" value="details" className={button}>Save agent and notes</button>
              {v.status === "confirmed" && <button type="submit" name="intent" value="complete" className={button}>Mark completed</button>}
              {open && <button type="submit" name="intent" value="cancel" className={button}>Cancel viewing</button>}
            </div>
          </form>
        </details>
      )}
    </li>
  );
}

function Calendar({ viewings, data, base, params }: { viewings: AdminViewing[] } & Pick<Props, "data" | "base" | "params">) {
  const today = nowInPhnomPenh().date;
  const month = /^\d{4}-\d{2}$/.test(params.month ?? "") ? params.month! : today.slice(0, 7);
  const first = `${month}-01`;
  const lead = new Map(data.leads.map((l) => [l.id, l.name]));
  const weekday = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday first
  const days: string[] = [];
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) days.push(day);
  const shift = (by: number) => {
    const date = new Date(`${first}T00:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() + by);
    return `${base}/appointments${query(params, { view: "calendar", month: date.toISOString().slice(0, 7) })}`;
  };
  const title = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${first}T00:00:00Z`));

  return (
    <section aria-label={`Calendar, ${title}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <Link className={button} href={shift(-1)}>Previous</Link>
        <h2 className="text-2xl">{title}</h2>
        <Link className={button} href={shift(1)}>Next</Link>
      </div>
      {/* A grid on wide screens; a list of days with appointments on narrow ones. */}
      <ol className="grid gap-px border border-line bg-line md:grid-cols-7">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <li key={d} aria-hidden className="hidden bg-sand px-2 py-1 text-xs font-bold md:block">{d}</li>)}
        {Array.from({ length: weekday }, (_, i) => <li key={`blank-${i}`} aria-hidden className="hidden bg-ivory md:block" />)}
        {days.map((day) => {
          const list = viewings.filter((v) => slotOf(v).date === day && v.status !== "cancelled");
          return (
            <li key={day} className={`min-h-24 bg-white p-2 text-xs ${list.length === 0 ? "hidden md:block" : ""}`}>
              <p className={`font-bold ${day === today ? "text-forest underline" : "text-stone"}`}><span className="md:hidden">{formatDate(day)}</span><span className="hidden md:inline">{Number(day.slice(8))}</span></p>
              {list.map((v) => (
                <Link key={v.id} href={`${base}/leads/${v.leadId}`} className={`mt-1 block px-1.5 py-1 ${v.status === "confirmed" ? "bg-forest text-ivory" : "bg-sand"}`}>
                  {slotOf(v).time} {lead.get(v.leadId)} <span className="sr-only">({v.status})</span>
                </Link>
              ))}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs text-stone">Green: confirmed. Beige: pending or completed. Cancelled viewings are hidden.</p>
    </section>
  );
}

export function Appointments({ data, base, params, update, canExport }: Props) {
  const viewings = filterViewings(data, params);
  const calendar = params.view === "calendar";
  const tab = (view: string, label: string) => (
    <Link href={`${base}/appointments${query(params, { view, saved: undefined, problem: undefined })}`} aria-current={(view === "calendar") === calendar ? "page" : undefined} className={`${button} aria-[current]:bg-forest aria-[current]:text-ivory`}>
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader title="Appointments" description="Viewing requests in Cambodia time (Asia/Phnom_Penh). Each viewing is one hour.">
        {tab("list", "List")}
        {tab("calendar", "Calendar")}
        {canExport && <a className={button} href={`${base}/export/appointments${query(params, { view: undefined, month: undefined, saved: undefined, problem: undefined })}`}>Export CSV</a>}
      </PageHeader>
      <p role="status" className="mb-3 text-sm font-semibold text-forest empty:hidden">{params.saved ? "Appointment saved." : ""}</p>
      <p role="alert" className="mb-3 text-sm font-semibold text-red-800 empty:hidden">{PROBLEMS[params.problem ?? ""] ?? ""}</p>
      <form action={`${base}/appointments`} className="mb-4 flex flex-wrap items-end gap-3">
        <input type="hidden" name="view" value={calendar ? "calendar" : "list"} />
        <Filter name="status" label="Status" value={params.status} options={[["pending", "Pending"], ["confirmed", "Confirmed"], ["completed", "Completed"], ["cancelled", "Cancelled"]]} />
        <Filter name="agent" label="Agent" value={params.agent} options={[["none", "No agent"], ...data.agents.map((a) => [a.id, a.name] as [string, string])]} />
        <DateFilter name="from" label="From" value={params.from} />
        <DateFilter name="to" label="To" value={params.to} />
        <button type="submit" className={button}>Apply</button>
      </form>
      {calendar ? <Calendar viewings={viewings} data={data} base={base} params={params} />
        : viewings.length === 0 ? <Empty>No viewing requests match.</Empty>
        : <ul className="space-y-3">{viewings.map((v) => <Item key={v.id} viewing={v} data={data} base={base} update={update} />)}</ul>}
    </>
  );
}
