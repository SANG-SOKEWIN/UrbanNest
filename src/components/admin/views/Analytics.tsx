import { Chart } from "@/components/admin/charts";
import { button, Empty, PageHeader, Panel, Stat } from "@/components/admin/ui";
import { DateFilter } from "@/components/admin/views/Leads";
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
  const range = rangeFrom(params);
  const selected = inRange(data, range);
  const s = summary(selected);
  const d = distributions(selected);
  const viewingDates = selected.viewings.map((v) => v.createdAt);

  return (
    <>
      <PageHeader title="Analytics" description="Calculated from current records only. Enquiries are deleted after 30 days, so older periods will be empty." />
      <form action={`${base}/analytics`} className="mb-4 flex flex-wrap items-end gap-3">
        <DateFilter name="from" label="From" value={range.from} />
        <DateFilter name="to" label="To" value={range.to} />
        <button type="submit" className={button}>Apply</button>
      </form>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Leads" value={s.leads} note={METRIC_DEFINITIONS.range} />
        <Stat label="Lead to viewing" value={percent(s.viewingRate)} note={METRIC_DEFINITIONS.viewingRate} />
        <Stat label="Lead to closed" value={percent(s.closedRate)} note={METRIC_DEFINITIONS.closedRate} />
        <Stat label="Telegram delivery" value={percent(s.deliveryRate)} note={METRIC_DEFINITIONS.deliveryRate} />
      </dl>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Lead volume"><Chart title="Leads" type="line" data={perDay(selected.leads.map((l) => l.createdAt), range)} /></Panel>
        <Panel title="Viewing requests"><Chart title="Viewing requests" type="line" data={perDay(viewingDates, range)} /></Panel>
        <Panel title="Leads by property type"><Chart title="Leads" data={d.byType} /></Panel>
        <Panel title="Leads by location"><Chart title="Leads" data={d.byLocation} /></Panel>
        <Panel title="Enquiry type"><Chart title="Leads" data={d.byKind} /></Panel>
        <Panel title="Lead stage"><Chart title="Leads" type="rows" data={d.byStage} /></Panel>
        <Panel title="Most-requested properties" className="xl:col-span-2">
          <p className="mb-2 text-xs text-stone">{METRIC_DEFINITIONS.mostRequested}</p>
          {d.mostRequested.length === 0 ? <Empty>No data for this selection.</Empty> : <Chart title="Leads" type="rows" data={d.mostRequested} />}
        </Panel>
      </div>
    </>
  );
}
