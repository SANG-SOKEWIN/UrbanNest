import Link from "next/link";
import { Badge, button, Empty, input, link, PageHeader, Table, when } from "@/components/admin/ui";
import { filterLeads, paginate, query, type Params } from "@/lib/admin/filters";
import { LEAD_STAGES, type Dataset } from "@/lib/admin/types";
import { KIND_NAMES } from "@/lib/admin/metrics";
import { KIND_LABEL } from "@/lib/enquiries/validation";

export function Filter({ name, label, value, options, all = "All" }: { name: string; label: string; value?: string; options: [string, string][]; all?: string }) {
  return (
    <label className="min-w-36 flex-1 text-xs font-bold text-stone uppercase">
      {label}
      <select name={name} defaultValue={value ?? ""} className={`${input} mt-1 font-normal normal-case`}>
        <option value="">{all}</option>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  );
}

export const DateFilter = ({ name, label, value }: { name: string; label: string; value?: string }) => (
  <label className="text-xs font-bold text-stone uppercase">
    {label}
    <input type="date" name={name} defaultValue={value} className={`${input} mt-1 font-normal`} />
  </label>
);

export function Leads({ data, base, params, canExport }: { data: Dataset; base: string; params: Params; canExport?: boolean }) {
  const filtered = filterLeads(data, params);
  const { rows, page, pages, total } = paginate(filtered, params.page);
  const property = new Map(data.properties.map((p) => [p.id, p.title]));
  const agent = new Map(data.agents.map((a) => [a.id, a.name]));
  const agents: [string, string][] = [["none", "Unassigned"], ...data.agents.map((a) => [a.id, a.name] as [string, string])];

  return (
    <>
      <PageHeader title="Leads" description={`${total} matching enquiries`}>
        {canExport && <a href={`${base}/export/leads${query(params, { page: undefined })}`} className={button}>Export CSV</a>}
      </PageHeader>
      <form action={`${base}/leads`} className="mb-4 flex flex-wrap items-end gap-3">
        <label className="min-w-44 flex-2 text-xs font-bold text-stone uppercase">
          Search
          <input type="search" name="q" defaultValue={params.q} placeholder="Name, reference, phone, property" className={`${input} mt-1 font-normal normal-case`} />
        </label>
        <Filter name="status" label="Stage" value={params.status} options={LEAD_STAGES.map((s) => [s.value, s.label])} />
        <Filter name="kind" label="Type" value={params.kind} options={KIND_NAMES} />
        <Filter name="agent" label="Agent" value={params.agent} options={agents} />
        <DateFilter name="from" label="From" value={params.from} />
        <DateFilter name="to" label="To" value={params.to} />
        <Filter name="sort" label="Sort" all="Newest" value={params.sort} options={[["oldest", "Oldest"], ["updated", "Last updated"], ["name", "Name"]]} />
        <button type="submit" className={button}>Apply</button>
        <Link href={`${base}/leads`} className={`${link} flex min-h-11 items-center text-sm`}>Clear</Link>
      </form>
      {rows.length === 0 ? <Empty>No enquiries match.</Empty> : (
        <Table label="Leads" head={["Reference", "Customer", "Enquiry", "Submitted", "Stage", "Agent", "Updated"]}>
          {rows.map((l) => (
            <tr key={l.id}>
              <td><Link className={`${link} whitespace-nowrap`} href={`${base}/leads/${l.id}`}>{l.reference}</Link></td>
              <td><span className="font-semibold">{l.name}</span><span className="block text-stone">{l.phone}</span>{l.email && <span className="block text-stone">{l.email}</span>}</td>
              <td>{KIND_LABEL[l.kind]}<span className="block text-stone">{property.get(l.propertyId ?? "") ?? "No property"}</span></td>
              <td>{when(l.createdAt)}</td>
              <td><Badge value={l.status} /></td>
              <td>{agent.get(l.agentId ?? "") ?? <span className="text-stone">Unassigned</span>}</td>
              <td>{when(l.updatedAt)}</td>
            </tr>
          ))}
        </Table>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3 text-sm">
          {page > 1 ? <Link className={button} href={`${base}/leads${query(params, { page: String(page - 1) })}`}>Previous</Link> : <span />}
          <span>Page {page} of {pages}</span>
          {page < pages ? <Link className={button} href={`${base}/leads${query(params, { page: String(page + 1) })}`}>Next</Link> : <span />}
        </nav>
      )}
    </>
  );
}
