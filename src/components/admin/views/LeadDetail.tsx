import Link from "next/link";
import { SelectForm, Submit, type Action } from "@/components/admin/controls";
import { Badge, button, Empty, input, link, PageHeader, Panel, primary, when } from "@/components/admin/ui";
import { LEAD_STAGES, type AdminLead, type Dataset, type LeadEvent } from "@/lib/admin/types";
import { KIND_LABEL } from "@/lib/enquiries/validation";
import { formatDate } from "@/lib/format";

interface Props {
  data: Dataset;
  lead: AdminLead;
  events: LeadEvent[];
  base: string;
  /** Absent in the read-only demo. */
  actions?: { setStage: Action; assignLead: Action; addEntry: Action };
}

export function LeadDetail({ data, lead, events, base, actions }: Props) {
  const property = data.properties.find((p) => p.id === lead.propertyId);
  const agent = new Map(data.agents.map((a) => [a.id, a.name]));
  const viewing = data.viewings.find((v) => v.leadId === lead.id);
  const details: [string, React.ReactNode][] = [
    ["Phone", <a key="p" className={link} href={`tel:${lead.phone}`}>{lead.phone}</a>],
    ["Email", lead.email ?? "—"],
    ["Preferred contact", lead.preferredContact],
    ["Enquiry type", `${KIND_LABEL[lead.kind]}${lead.topic ? `: ${lead.topic}` : ""}`],
    ["Property", property ? (actions ? <Link key="x" className={link} href={`${base}/properties/${property.id}`}>{property.title}</Link> : property.title) : "—"],
    ["Submitted", when(lead.createdAt)],
    ["Last updated", when(lead.updatedAt)],
    ["Message", lead.message ?? "—"],
  ];
  const entry = (type: "note" | "contact", title: string, buttonText: string) => (
    <form action={actions!.addEntry} className="space-y-2">
      <input type="hidden" name="leadId" value={lead.id} />
      <input type="hidden" name="type" value={type} />
      {type === "contact" && (
        <label className="block text-sm font-semibold">Method
          <select name="method" className={`${input} mt-1`}>{["Phone", "Telegram", "Email", "In person"].map((m) => <option key={m}>{m}</option>)}</select>
        </label>
      )}
      <label className="block text-sm font-semibold">{title}
        <textarea name="body" required maxLength={1900} rows={3} className={`${input} mt-1 py-2`} />
      </label>
      <Submit className={primary}>{buttonText}</Submit>
    </form>
  );

  return (
    <>
      <PageHeader title={lead.name} description={lead.reference}>
        <Badge value={lead.status} />
        <Link href={`${base}/leads`} className={button}>All leads</Link>
      </PageHeader>
      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <Panel title="Customer and enquiry">
            <dl className="divide-y divide-line text-sm">
              {details.map(([term, value]) => (
                <div key={term} className="grid gap-1 py-2 sm:grid-cols-[10rem_1fr]">
                  <dt className="font-semibold text-stone">{term}</dt>
                  <dd className="break-words whitespace-pre-wrap">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel title="Activity timeline">
            {events.length === 0 ? <Empty>No activity recorded.</Empty> : (
              <ol className="space-y-3 border-l-2 border-line pl-4 text-sm">
                {events.map((e) => (
                  <li key={e.id}>
                    <p className="text-xs font-bold text-stone uppercase">{e.type === "contact" ? "Contact" : e.type} · {when(e.createdAt)}{e.actorId ? ` · ${agent.get(e.actorId) ?? ""}` : ""}</p>
                    <p className="break-words whitespace-pre-wrap">{e.body}</p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="Pipeline">
            {actions ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold">Stage</p>
                <SelectForm action={actions.setStage} hidden={{ leadId: lead.id }} name="stage" label="Stage" value={lead.status} options={[...LEAD_STAGES]} />
                <p className="text-sm font-semibold">Assigned agent</p>
                <SelectForm action={actions.assignLead} hidden={{ leadId: lead.id }} name="agentId" label="Assigned agent" value={lead.agentId ?? ""}
                  options={[{ value: "", label: "Unassigned" }, ...data.agents.filter((a) => a.active || a.id === lead.agentId).map((a) => ({ value: a.id, label: a.name }))]} />
              </div>
            ) : (
              <p className="text-sm">Assigned to {agent.get(lead.agentId ?? "") ?? "nobody"}. Changes are disabled in the demo.</p>
            )}
          </Panel>
          {viewing && (
            <Panel title="Viewing">
              <p className="text-sm">{formatDate(viewing.scheduledDate ?? viewing.preferredDate)}, {viewing.scheduledTime ?? viewing.preferredTime} <Badge value={viewing.status} /></p>
              <Link className={`${link} mt-2 inline-flex min-h-11 items-center text-sm`} href={`${base}/appointments?view=list`}>Manage appointments</Link>
            </Panel>
          )}
          {actions && <Panel title="Internal note">{entry("note", "Note", "Add note")}</Panel>}
          {actions && <Panel title="Contact history">{entry("contact", "What happened", "Record contact")}</Panel>}
        </div>
      </div>
    </>
  );
}
