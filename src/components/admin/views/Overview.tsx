import Link from "next/link";
import { Chart } from "@/components/admin/charts";
import { Badge, button, Empty, link, PageHeader, Panel, primary, Stat, when } from "@/components/admin/ui";
import { distributions, localDate, perDay, summary } from "@/lib/admin/metrics";
import type { Dataset } from "@/lib/admin/types";
import { addDays, KIND_LABEL, nowInPhnomPenh } from "@/lib/enquiries/validation";
import { formatDate } from "@/lib/format";

export function Overview({ data, base, readOnly }: { data: Dataset; base: string; readOnly?: boolean }) {
  const s = summary(data);
  const today = nowInPhnomPenh().date;
  const lead = new Map(data.leads.map((l) => [l.id, l]));
  const property = new Map(data.properties.map((p) => [p.id, p.title]));
  const upcoming = data.viewings
    .filter((v) => v.status === "confirmed" && (v.scheduledDate ?? "") >= today)
    .sort((a, b) => `${a.scheduledDate}${a.scheduledTime}`.localeCompare(`${b.scheduledDate}${b.scheduledTime}`))
    .slice(0, 5);
  const trend = perDay(data.leads.map((l) => l.createdAt), { from: addDays(today, -29), to: today });
  const stats: [string, number][] = [
    ["Total properties", s.properties], ["Published", s.published], ["Total leads", s.leads], ["New leads", s.newLeads],
    ["Pending viewing requests", s.pendingViewings], ["Confirmed appointments", s.confirmedViewings],
    ["Closed leads", s.closedLeads], ["Alerts sent", s.sent], ["Alerts failed", s.failed],
  ];

  return (
    <>
      <PageHeader title="Overview" description="Figures are counted from current records. Enquiries are kept for 30 days.">
        {!readOnly && <Link href={`${base}/properties/new`} className={primary}>Add property</Link>}
        <Link href={`${base}/leads`} className={button}>Manage leads</Link>
      </PageHeader>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {stats.map(([label, value]) => <Stat key={label} label={label} value={value} />)}
      </dl>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Leads, last 30 days"><Chart title="Leads" type="line" data={trend} /></Panel>
        <Panel title="Properties by location"><Chart title="Properties" data={distributions(data).inventory} /></Panel>
        <Panel title="Recent enquiries" action={<Link className={link} href={`${base}/leads`}>All</Link>}>
          {data.leads.length === 0 ? <Empty>No enquiries yet.</Empty> : (
            <ul className="divide-y divide-line text-sm">
              {data.leads.slice(0, 5).map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span><Link className={link} href={`${base}/leads/${l.id}`}>{l.name}</Link><span className="block text-stone">{KIND_LABEL[l.kind]} · {formatDate(localDate(l.createdAt))}</span></span>
                  <Badge value={l.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Upcoming viewings" action={<Link className={link} href={`${base}/appointments`}>All</Link>}>
          {upcoming.length === 0 ? <Empty>No confirmed viewings ahead.</Empty> : (
            <ul className="divide-y divide-line text-sm">
              {upcoming.map((v) => (
                <li key={v.id} className="py-2">
                  <span className="font-semibold">{formatDate(v.scheduledDate!)}, {v.scheduledTime}</span>
                  <span className="block text-stone">{property.get(v.propertyId)} · {lead.get(v.leadId)?.name}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Recent notification activity" className="xl:col-span-2" action={<Link className={link} href={`${base}/notifications`}>All</Link>}>
          {data.notifications.length === 0 ? <Empty>No notifications yet.</Empty> : (
            <ul className="divide-y divide-line text-sm">
              {data.notifications.slice(0, 5).map((n) => (
                <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>{lead.get(n.leadId ?? "")?.reference ?? "—"} · {when(n.attemptedAt ?? n.createdAt)}</span>
                  <Badge value={n.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
