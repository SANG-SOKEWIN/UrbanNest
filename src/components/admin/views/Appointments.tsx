import { CalendarCheck, ChevronDown, ChevronLeft, ChevronRight, Download } from "lucide-react";
import Link from "next/link";
import { DateFilter, Filter, FilterBar } from "@/components/admin/Filters";
import { FormSelect } from "@/components/admin/FormSelect";
import type { Action } from "@/components/admin/controls";
import { Badge, button, card, Empty, fieldLabel, input, link, PageHeader, primary, shortDate } from "@/components/admin/ui";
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

  const [dayNumber, monthName] = shortDate(slot.date).split(" ");

  return (
    <li className={`${card} p-4`}>
      <div className="flex flex-wrap items-start gap-3">
        <p aria-hidden className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-soft py-1.5 leading-4 text-primary">
          <span className="text-lg font-semibold tabular-nums">{dayNumber}</span>
          <span className="text-xs">{monthName}</span>
        </p>
        <div className="min-w-0 flex-1 basis-52">
          <p className="font-semibold tabular-nums">{formatDate(slot.date)}, {slot.time}</p>
          <p>{property?.title} · <Link className={link} href={`${base}/leads/${v.leadId}`}>{lead?.name}</Link> <span className="text-muted">{lead?.reference}</span></p>
          <p className="text-[0.8125rem] text-muted">Asked for {formatDate(v.preferredDate)}, {v.preferredTime} · {agent?.name ?? "No agent"}</p>
          {v.notes && !update && <p className="mt-1">{v.notes}</p>}
        </div>
        <Badge value={v.status} />
      </div>
      {update && (
        <details className="group mt-3 border-t border-border pt-2">
          <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1 font-medium text-primary pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
            <ChevronDown aria-hidden size={16} className="transition-transform group-open:rotate-180" />
            Manage<span className="sr-only"> viewing for {lead?.name}</span>
          </summary>
          <form action={update} className="grid gap-3 pt-2 sm:grid-cols-3">
            <input type="hidden" name="viewingId" value={v.id} />
            <label><span className={fieldLabel}>Date</span><input type="date" name="date" defaultValue={slot.date} className={input} disabled={!open} /></label>
            <FormSelect key={slot.time} name="time" label="Time (Cambodia)" defaultValue={slot.time} options={TIME_SLOTS.map((t) => ({ value: t, label: t }))} />
            <FormSelect key={v.agentId ?? "none"} name="agentId" label="Agent" defaultValue={v.agentId ?? ""}
              options={[{ value: "", label: "None" }, ...data.agents.filter((a) => a.active || a.id === v.agentId).map((a) => ({ value: a.id, label: a.name }))]} />
            <label className="sm:col-span-3"><span className={fieldLabel}>Internal notes</span><textarea name="notes" rows={2} maxLength={4000} defaultValue={v.notes ?? ""} className={`${input} py-2`} /></label>
            <div className="flex flex-wrap gap-2 sm:col-span-3">
              {open && <button type="submit" name="intent" value="confirm" className={primary}>{v.status === "confirmed" ? "Reschedule" : "Confirm"}</button>}
              <button type="submit" name="intent" value="details" className={button}>Save agent and notes</button>
              {v.status === "confirmed" && <button type="submit" name="intent" value="complete" className={button}>Mark completed</button>}
              {open && <button type="submit" name="intent" value="cancel" className={`${button} text-danger sm:ml-auto`}>Cancel viewing</button>}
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
    <section aria-label={`Calendar, ${title}`} className={`${card} overflow-hidden`}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
        <Link className={button} href={shift(-1)}><ChevronLeft aria-hidden size={16} /><span className="max-sm:sr-only">Previous</span></Link>
        <h2 className="text-base">{title}</h2>
        <Link className={button} href={shift(1)}><span className="max-sm:sr-only">Next</span><ChevronRight aria-hidden size={16} /></Link>
      </div>
      {/* A grid on wide screens; a list of days with appointments on narrow ones. */}
      <ol className="grid gap-px bg-border md:grid-cols-7">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <li key={d} aria-hidden className="hidden bg-canvas px-2 py-1.5 text-xs font-medium text-muted md:block">{d}</li>)}
        {Array.from({ length: weekday }, (_, i) => <li key={`blank-${i}`} aria-hidden className="hidden bg-canvas md:block" />)}
        {days.map((day) => {
          const list = viewings.filter((v) => slotOf(v).date === day && v.status !== "cancelled");
          return (
            <li key={day} className={`min-h-24 min-w-0 bg-card p-1.5 text-xs ${list.length === 0 ? "hidden md:block" : ""}`}>
              <p>
                <span className="font-medium md:hidden">{formatDate(day)}</span>
                <span className={`hidden size-6 items-center justify-center rounded-full tabular-nums md:inline-flex ${day === today ? "bg-primary font-semibold text-white" : "text-muted"}`}>{Number(day.slice(8))}</span>
              </p>
              {list.map((v) => (
                <Link key={v.id} href={`${base}/leads/${v.leadId}`}
                  className={`relative mt-1 block truncate rounded-md px-1.5 py-1 max-md:py-2 ${v.status === "confirmed" ? "on-dark bg-primary text-white" : v.status === "pending" ? "bg-warning-soft text-warning" : "bg-[#eef1ef] text-[#4c5750]"}`}>
                  {slotOf(v).time} {lead.get(v.leadId)} <span className="sr-only">({v.status})</span>
                </Link>
              ))}
            </li>
          );
        })}
        {Array.from({ length: (7 - ((weekday + days.length) % 7)) % 7 }, (_, i) => <li key={`end-${i}`} aria-hidden className="hidden bg-canvas md:block" />)}
      </ol>
      <ul className="flex flex-wrap gap-4 border-t border-border px-3 py-2 text-xs text-muted">
        {[["bg-primary", "Confirmed"], ["bg-warning", "Pending"], ["bg-control", "Completed"]].map(([color, text]) => (
          <li key={text} className="flex items-center gap-1.5"><span aria-hidden className={`size-2 rounded-full ${color}`} />{text}</li>
        ))}
        <li className="ml-auto">Cancelled viewings are hidden.</li>
      </ul>
    </section>
  );
}

export function Appointments({ data, base, params, update, canExport }: Props) {
  const viewings = filterViewings(data, params);
  const calendar = params.view === "calendar";
  const tab = (view: string, label: string) => (
    <Link href={`${base}/appointments${query(params, { view, saved: undefined, problem: undefined })}`} aria-current={(view === "calendar") === calendar ? "page" : undefined}
      className="inline-flex min-h-8 items-center rounded-md px-3 font-medium text-[#4c5750] hover:text-ink pointer-coarse:min-h-10 aria-[current]:bg-card aria-[current]:text-ink aria-[current]:shadow-sm">
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader title="Appointments" description="Viewing requests in Cambodia time (Asia/Phnom_Penh). Each viewing is one hour.">
        <div className="inline-flex gap-0.5 rounded-lg bg-[#eef1ef] p-1">{tab("list", "List")}{tab("calendar", "Calendar")}</div>
        {canExport && <a className={button} href={`${base}/export/appointments${query(params, { view: undefined, month: undefined, saved: undefined, problem: undefined })}`}><Download aria-hidden size={16} />Export CSV</a>}
      </PageHeader>
      <p role="status" className="mb-3 rounded-lg bg-success-soft px-3 py-2 font-medium text-success empty:hidden">{params.saved ? "Appointment saved." : ""}</p>
      <p role="alert" className="mb-3 rounded-lg bg-danger-soft px-3 py-2 font-medium text-danger empty:hidden">{PROBLEMS[params.problem ?? ""] ?? ""}</p>
      <FilterBar action={`${base}/appointments`} clear={`${base}/appointments?view=${calendar ? "calendar" : "list"}`}>
        <input type="hidden" name="view" value={calendar ? "calendar" : "list"} />
        <Filter name="status" label="Status" value={params.status} options={[["pending", "Pending"], ["confirmed", "Confirmed"], ["completed", "Completed"], ["cancelled", "Cancelled"]]} />
        <Filter name="agent" label="Agent" value={params.agent} options={[["none", "No agent"], ...data.agents.map((a) => [a.id, a.name] as [string, string])]} />
        <DateFilter name="from" label="From" value={params.from} />
        <DateFilter name="to" label="To" value={params.to} />
      </FilterBar>
      {calendar ? <Calendar viewings={viewings} data={data} base={base} params={params} />
        : viewings.length === 0 ? <div className={card}><Empty icon={CalendarCheck}>No viewing requests match.</Empty></div>
        : <ul className="space-y-3">{viewings.map((v) => <Item key={v.id} viewing={v} data={data} base={base} update={update} />)}</ul>}
    </>
  );
}
