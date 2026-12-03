import { Download, Users } from "lucide-react";
import Link from "next/link";
import { DateFilter, Filter, FilterBar, SearchFilter } from "@/components/admin/Filters";
import { Avatar, Badge, button, card, Empty, PageHeader, Pagination, Table, when } from "@/components/admin/ui";
import { filterLeads, paginate, query, type Params } from "@/lib/admin/filters";
import { KIND_NAMES } from "@/lib/admin/metrics";
import { LEAD_STAGES, type Dataset } from "@/lib/admin/types";
import { KIND_LABEL } from "@/lib/enquiries/validation";

export function Leads({ data, base, params, canExport }: { data: Dataset; base: string; params: Params; canExport?: boolean }) {
  const filtered = filterLeads(data, params);
  const { rows, page, pages, total } = paginate(filtered, params.page);
  const property = new Map(data.properties.map((p) => [p.id, p.title]));
  const agent = new Map(data.agents.map((a) => [a.id, a.name]));
  const agents: [string, string][] = [["none", "Unassigned"], ...data.agents.map((a) => [a.id, a.name] as [string, string])];

  return (
    <>
      <PageHeader title="Leads" description={`${total} matching enquiries`}>
        {canExport && <a href={`${base}/export/leads${query(params, { page: undefined })}`} className={button}><Download aria-hidden size={16} />Export CSV</a>}
      </PageHeader>
      <FilterBar action={`${base}/leads`} clear={`${base}/leads`}>
        <SearchFilter value={params.q} placeholder="Name, reference, phone, property" />
        <Filter name="status" label="Stage" value={params.status} options={LEAD_STAGES.map((s) => [s.value, s.label])} />
        <Filter name="kind" label="Type" value={params.kind} options={KIND_NAMES} />
        <Filter name="agent" label="Agent" value={params.agent} options={agents} />
        <DateFilter name="from" label="From" value={params.from} />
        <DateFilter name="to" label="To" value={params.to} />
        <Filter name="sort" label="Sort" all="Newest" value={params.sort} options={[["oldest", "Oldest"], ["updated", "Last updated"], ["name", "Name"]]} />
      </FilterBar>
      {rows.length === 0 ? <div className={card}><Empty icon={Users}>No enquiries match.</Empty></div> : (
        <Table label="Leads" head={["Customer", "Reference", "Enquiry", "Stage", "Agent", "Submitted", "Updated"]}>
          {rows.map((l) => (
            <tr key={l.id}>
              <td>
                <div className="flex items-center gap-3">
                  <Avatar name={l.name} />
                  <span className="min-w-0">
                    <span className="block font-medium whitespace-nowrap">{l.name}</span>
                    <span className="block text-[0.8125rem] text-muted tabular-nums">{l.phone}</span>
                    {l.email && <span className="block text-[0.8125rem] text-muted">{l.email}</span>}
                  </span>
                </div>
              </td>
              <td><Link className="font-medium whitespace-nowrap text-primary tabular-nums hover:underline" href={`${base}/leads/${l.id}`}>{l.reference}</Link></td>
              <td>{KIND_LABEL[l.kind]}<span className="block text-[0.8125rem] text-muted">{property.get(l.propertyId ?? "") ?? "No property"}</span></td>
              <td><Badge value={l.status} /></td>
              <td className="whitespace-nowrap">{agent.get(l.agentId ?? "") ?? <span className="text-muted">Unassigned</span>}</td>
              <td className="text-[0.8125rem] text-muted tabular-nums">{when(l.createdAt)}</td>
              <td className="text-[0.8125rem] text-muted tabular-nums">{when(l.updatedAt)}</td>
            </tr>
          ))}
        </Table>
      )}
      {total > 0 && <Pagination page={page} pages={pages} total={total} noun="enquiries" href={(n) => `${base}/leads${query(params, { page: String(n) })}`} />}
    </>
  );
}
