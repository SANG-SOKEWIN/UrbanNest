import { CalendarClock, Send, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { BarList } from "@/components/admin/BarList";
import { TrendChart } from "@/components/admin/charts";
import { DateFilter } from "@/components/admin/Filters";
import { button, PageHeader, Panel, shortDate, Stat } from "@/components/admin/ui";
import type { Params } from "@/lib/admin/filters";
import { distributions, inRange, METRIC_DEFINITIONS, percent, perDay, summary, type Range } from "@/lib/admin/metrics";
import type { Dataset } from "@/lib/admin/types";
import { addDays, nowInPhnomPenh } from "@/lib/enquiries/validation";

/** The last 30 days unless two valid dates in order are given. */
export function rangeFrom(params: Params, today = nowInPhnomPenh().date): Range {
  const valid = (value?: string) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : null);
  const to = valid(params.to) ?? today;
  const from = valid(params.from) ?? addDays(to, -29);
  return from <= to ? { from, to } : { from: to, to };
}

export function Analytics({ data, base, params }: { data: Dataset; base: string; params: Params }) {
  const today = nowInPhnomPenh().date;
  const range = rangeFrom(params, today);
  const selected = inRange(data, range);
  const s = summary(selected);
  const d = distributions(selected);
  const preset = range.to === today && params.range !== "custom" ? [7, 30].find((n) => range.from === addDays(today, 1 - n)) : undefined;
  const custom = !preset;

  const segment = (label: string, href: string, active: boolean) => (
    <Link href={href} aria-current={active ? "true" : undefined}
      className="inline-flex min-h-8 items-center rounded-md px-3 font-medium text-[#4c5750] hover:text-ink pointer-coarse:min-h-10 aria-[current]:bg-card aria-[current]:text-ink aria-[current]:shadow-sm">
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader title="Analytics" description={`${shortDate(range.from)} to ${shortDate(range.to)}. Enquiries are deleted after 30 days, so older periods are empty.`}>
        <nav aria-label="Date range" className="inline-flex gap-0.5 rounded-lg bg-[#eef1ef] p-1">
          {segment("Last 7 days", `${base}/analytics?from=${addDays(today, -6)}&to=${today}`, preset === 7)}
          {segment("Last 30 days", `${base}/analytics`, preset === 30)}
          {segment("Custom range", `${base}/analytics?range=custom&from=${range.from}&to=${range.to}`, custom)}
        </nav>
      </PageHeader>
      {custom && (
        <form action={`${base}/analytics`} className="mb-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="range" value="custom" />
          <DateFilter key={range.from} name="from" label="From" value={range.from} />
          <DateFilter key={range.to} name="to" label="To" value={range.to} />
          <button type="submit" className={button}>Apply</button>
        </form>
      )}

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Leads" value={s.leads} icon={Users} info={METRIC_DEFINITIONS.range} hint="Submitted in this period" />
        <Stat label="Lead to viewing" value={percent(s.viewingRate)} icon={CalendarClock} info={METRIC_DEFINITIONS.viewingRate} hint="Have a viewing request" />
        <Stat label="Lead to closed" value={percent(s.closedRate)} icon={Trophy} info={METRIC_DEFINITIONS.closedRate} hint={`${s.closedLeads} currently closed`} />
        <Stat label="Telegram delivery" value={percent(s.deliveryRate)} icon={Send} info={METRIC_DEFINITIONS.deliveryRate} hint={`${s.sent} sent, ${s.failed} failed`} />
      </dl>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Lead volume">
          <TrendChart title="Lead volume" unit="leads" data={perDay(selected.leads.map((l) => l.createdAt), range)} />
        </Panel>
        <Panel title="Viewing requests" info={METRIC_DEFINITIONS.range}>
          <TrendChart title="Viewing requests" unit="requests" data={perDay(selected.viewings.map((v) => v.createdAt), range)} />
        </Panel>
      </div>
      <div className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Panel title="Lead stage"><BarList label="Lead stage" data={d.byStage} share /></Panel>
        <Panel title="Enquiry type"><BarList label="Enquiry type" data={d.byKind} share /></Panel>
        <Panel title="Most-requested properties" info={METRIC_DEFINITIONS.mostRequested}><BarList label="Most-requested properties" data={d.mostRequested} /></Panel>
        <Panel title="Leads by property type" info="Leads that name a property, grouped by that property."><BarList label="Leads by property type" data={d.byType} share /></Panel>
        <Panel title="Leads by location" info="Leads that name a property, grouped by that property."><BarList label="Leads by location" data={d.byLocation} share /></Panel>
      </div>
    </>
  );
}
