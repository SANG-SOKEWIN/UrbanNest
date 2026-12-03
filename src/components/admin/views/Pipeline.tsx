import Link from "next/link";
import type { Action } from "@/components/admin/controls";
import { PipelineBoard } from "@/components/admin/PipelineBoard";
import { button, link, PageHeader } from "@/components/admin/ui";
import { DateFilter, Filter } from "@/components/admin/views/Leads";
import { filterLeads, type Params } from "@/lib/admin/filters";
import { KIND_NAMES, localDate } from "@/lib/admin/metrics";
import type { Dataset } from "@/lib/admin/types";
import { KIND_LABEL } from "@/lib/enquiries/validation";
import { formatDate } from "@/lib/format";

export function Pipeline({ data, base, params, setStage }: { data: Dataset; base: string; params: Params; setStage?: Action }) {
  const property = new Map(data.properties.map((p) => [p.id, p.title]));
  const agent = new Map(data.agents.map((a) => [a.id, a.name]));
  const cards = filterLeads(data, { kind: params.kind, agent: params.agent, from: params.from, to: params.to }).map((l) => ({
    id: l.id, reference: l.reference, name: l.name, kind: KIND_LABEL[l.kind], property: property.get(l.propertyId ?? "") ?? "No property",
    agent: agent.get(l.agentId ?? "") ?? "Unassigned", created: formatDate(localDate(l.createdAt)), status: l.status,
  }));

  return (
    <>
      <PageHeader title="Sales Pipeline" description={`${cards.length} enquiries. Drag a card, or change its stage with the menu.`} />
      <form action={`${base}/pipeline`} className="mb-3 flex flex-wrap items-end gap-3">
        <Filter name="kind" label="Type" value={params.kind} options={KIND_NAMES} />
        <Filter name="agent" label="Agent" value={params.agent} options={[["none", "Unassigned"], ...data.agents.map((a) => [a.id, a.name] as [string, string])]} />
        <DateFilter name="from" label="From" value={params.from} />
        <DateFilter name="to" label="To" value={params.to} />
        <button type="submit" className={button}>Apply</button>
        <Link href={`${base}/pipeline`} className={`${link} flex min-h-11 items-center text-sm`}>Clear</Link>
      </form>
      <PipelineBoard cards={cards} base={base} setStage={setStage} />
    </>
  );
}
