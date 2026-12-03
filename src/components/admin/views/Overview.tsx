import { Building2, CalendarCheck, CalendarClock, Plus, Users } from "lucide-react";
import Link from "next/link";
import { BarList } from "@/components/admin/BarList";
import { TrendChart } from "@/components/admin/charts";
import { Avatar, Badge, button, Empty, link, PageHeader, Panel, primary, shortDate, Stat, when } from "@/components/admin/ui";
import { distributions, localDate, percent, perDay, summary } from "@/lib/admin/metrics";
import type { Dataset } from "@/lib/admin/types";
import { addDays, KIND_LABEL, nowInPhnomPenh } from "@/lib/enquiries/validation";

export function Overview({ data, base, readOnly }: { data: Dataset; base: string; readOnly?: boolean }) {
  const s = summary(data);
  const d = distributions(data);
  const today = nowInPhnomPenh().date;
  const lead = new Map(data.leads.map((l) => [l.id, l]));
  const property = new Map(data.properties.map((p) => [p.id, p.title]));
  const upcoming = data.viewings
    .filter((v) => v.status === "confirmed" && (v.scheduledDate ?? "") >= today)
    .sort((a, b) => `${a.scheduledDate}${a.scheduledTime}`.localeCompare(`${b.scheduledDate}${b.scheduledTime}`))
    .slice(0, 5);
  const trend = perDay(data.leads.map((l) => l.createdAt), { from: addDays(today, -29), to: today });
  // Counts of real records in two adjacent weeks; no derived "growth" figure.
  const between = (from: number, to: number) => data.leads.filter((l) => {
    const date = localDate(l.createdAt);
    return date >= addDays(today, from) && date <= addDays(today, to);
  }).length;
  const section = (path: string, text: string) => <Link className={`${link} shrink-0`} href={`${base}${path}`}>{text}</Link>;

  return (
    <>
      <PageHeader title="Overview" description="Counted from current records. Enquiries are kept for 30 days.">
        <Link href={`${base}/appointments`} className={button}><CalendarClock aria-hidden size={16} />Appointments</Link>
        <Link href={`${base}/leads`} className={button}><Users aria-hidden size={16} />Manage leads</Link>
        {!readOnly && <Link href={`${base}/properties/new`} className={primary}><Plus aria-hidden size={16} />Add property</Link>}
      </PageHeader>

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total leads" value={s.leads} icon={Users} href={`${base}/leads`} hint={`${between(-6, 0)} in the last 7 days, ${between(-13, -7)} the 7 before`} />
        <Stat label="Pending viewing requests" value={s.pendingViewings} icon={CalendarClock} href={`${base}/appointments?view=list&status=pending`} hint="Waiting for confirmation" />
        <Stat label="Confirmed appointments" value={s.confirmedViewings} icon={CalendarCheck} href={`${base}/appointments?view=list&status=confirmed`} hint={`${upcoming.length ? `Next: ${shortDate(upcoming[0].scheduledDate!)}` : "None coming up"}`} />
        <Stat label="Published listings" value={s.published} icon={Building2} href={`${base}/properties`} hint={`of ${s.properties} total properties`} />
      </dl>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-3">
        <Panel title="Leads, last 30 days" description="By Cambodia date submitted" className="xl:col-span-2">
          <TrendChart title="Leads" unit="leads" data={trend} height={232} />
        </Panel>
        <Panel title="Pipeline" description={`${s.newLeads} new · ${s.closedLeads} closed`} action={section("/pipeline", "Open")}>
          <BarList label="Leads by stage" data={d.byStage} />
        </Panel>

        <Panel title="Recent enquiries" action={section("/leads", "View all")} className="xl:col-span-2" flush>
          {data.leads.length === 0 ? <Empty icon={Users}>No enquiries yet.</Empty> : (
            <ul className="divide-y divide-border">
              {data.leads.slice(0, 5).map((l) => (
                <li key={l.id} className="relative flex items-center gap-3 px-4 py-2.5 hover:bg-canvas sm:px-5">
                  <Avatar name={l.name} />
                  <div className="min-w-0 flex-1">
                    <Link className="block truncate font-medium after:absolute after:inset-0" href={`${base}/leads/${l.id}`}>{l.name}</Link>
                    <p className="truncate text-[0.8125rem] text-muted">{KIND_LABEL[l.kind]}{l.propertyId ? ` · ${property.get(l.propertyId)}` : ""}</p>
                  </div>
                  <span className="hidden shrink-0 text-[0.8125rem] text-muted tabular-nums md:block">{when(l.createdAt)}</span>
                  <Badge value={l.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Upcoming viewings" action={section("/appointments", "View all")} flush>
          {upcoming.length === 0 ? <Empty icon={CalendarCheck}>No confirmed viewings ahead.</Empty> : (
            <ul className="divide-y divide-border">
              {upcoming.map((v) => {
                const [dayNumber, monthName] = shortDate(v.scheduledDate!).split(" ");
                return (
                  <li key={v.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                    <p className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-soft py-1 leading-4 text-primary">
                      <span className="text-base font-semibold tabular-nums">{dayNumber}</span>
                      <span className="text-[0.6875rem]">{monthName}</span>
                      <span className="sr-only">{v.scheduledDate}</span>
                    </p>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{property.get(v.propertyId)}</p>
                      <p className="truncate text-[0.8125rem] text-muted tabular-nums">{v.scheduledTime} · {lead.get(v.leadId)?.name}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Telegram alerts" action={section("/notifications", "View all")}>
          <dl className="grid grid-cols-3 gap-2">
            {([["Sent", s.sent], ["Failed", s.failed], ["Delivery", percent(s.deliveryRate)]] as const).map(([term, value]) => (
              <div key={term} className="rounded-lg bg-canvas p-3">
                <dt className="text-xs text-muted">{term}</dt>
                <dd className={`text-xl font-semibold tabular-nums ${term === "Failed" && s.failed > 0 ? "text-danger" : ""}`}>{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel title="Recent alert activity" flush>
          {data.notifications.length === 0 ? <Empty>No notifications yet.</Empty> : (
            <ul className="divide-y divide-border">
              {data.notifications.slice(0, 4).map((n) => (
                <li key={n.id} className="flex items-center justify-between gap-3 px-4 py-2 sm:px-5">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{lead.get(n.leadId ?? "")?.reference ?? "—"}</span>
                    <span className="block text-[0.8125rem] text-muted">{when(n.attemptedAt ?? n.createdAt)}</span>
                  </span>
                  <Badge value={n.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Properties by location" description="All listings">
          <BarList label="Properties by location" data={d.inventory} share />
        </Panel>
      </div>
    </>
  );
}
