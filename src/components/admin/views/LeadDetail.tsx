import { CalendarCheck, CircleDot, Mail, MessageSquare, Phone, StickyNote, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { SelectForm, Submit, type Action } from "@/components/admin/controls";
import { FormSelect } from "@/components/admin/FormSelect";
import { Avatar, Badge, button, Empty, fieldLabel, input, link, PageHeader, Panel, primary, when } from "@/components/admin/ui";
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

const EVENT: Record<LeadEvent["type"], [LucideIcon, string]> = {
  created: [CircleDot, "Created"], status: [CircleDot, "Stage"], assigned: [UserRound, "Assignment"],
  note: [StickyNote, "Note"], contact: [MessageSquare, "Contact"], appointment: [CalendarCheck, "Appointment"],
};

export function LeadDetail({ data, lead, events, base, actions }: Props) {
  const property = data.properties.find((p) => p.id === lead.propertyId);
  const agent = new Map(data.agents.map((a) => [a.id, a.name]));
  const viewing = data.viewings.find((v) => v.leadId === lead.id);
  const details: [string, React.ReactNode][] = [
    ["Phone", <a key="p" className={link} href={`tel:${lead.phone}`}>{lead.phone}</a>],
    ["Email", lead.email ?? "—"],
    ["Preferred contact", <span key="c" className="capitalize">{lead.preferredContact}</span>],
    ["Enquiry type", `${KIND_LABEL[lead.kind]}${lead.topic ? `: ${lead.topic}` : ""}`],
    ["Property", property ? (actions ? <Link key="x" className={link} href={`${base}/properties/${property.id}`}>{property.title}</Link> : property.title) : "—"],
    ["Submitted", when(lead.createdAt)],
    ["Last updated", when(lead.updatedAt)],
    ["Message", lead.message ?? "—"],
  ];
  const entry = (type: "note" | "contact", title: string, buttonText: string) => (
    <form action={actions!.addEntry} className="space-y-3">
      <input type="hidden" name="leadId" value={lead.id} />
      <input type="hidden" name="type" value={type} />
      {type === "contact" && (
        <FormSelect name="method" label="Method" defaultValue="Phone" options={["Phone", "Telegram", "Email", "In person"].map((m) => ({ value: m, label: m }))} />
      )}
      <label className="block">
        <span className={fieldLabel}>{title}</span>
        <textarea name="body" required maxLength={1900} rows={3} className={`${input} py-2`} />
      </label>
      <Submit className={primary}>{buttonText}</Submit>
    </form>
  );

  return (
    <>
      <PageHeader title={lead.name} description={`${lead.reference} · ${KIND_LABEL[lead.kind]}`}>
        <Badge value={lead.status} />
        <a href={`tel:${lead.phone}`} className={button}><Phone aria-hidden size={16} />Call</a>
        {lead.email && <a href={`mailto:${lead.email}`} className={button}><Mail aria-hidden size={16} />Email</a>}
        <Link href={`${base}/leads`} className={button}>All leads</Link>
      </PageHeader>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <Panel title="Customer and enquiry" action={<Avatar name={lead.name} />}>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {details.map(([term, value]) => (
                <div key={term} className={term === "Message" ? "sm:col-span-2" : ""}>
                  <dt className="text-[0.8125rem] text-muted">{term}</dt>
                  <dd className="mt-0.5 break-words whitespace-pre-wrap">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel title="Activity timeline">
            {events.length === 0 ? <Empty>No activity recorded.</Empty> : (
              <ol>
                {events.map((e, i) => {
                  const [Icon, name] = EVENT[e.type];
                  return (
                    <li key={e.id} className="relative flex gap-3 pb-4 last:pb-0">
                      {i < events.length - 1 && <span aria-hidden className="absolute top-8 bottom-0 left-[0.9375rem] w-px bg-border" />}
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-soft text-primary"><Icon aria-hidden size={15} /></span>
                      <div className="min-w-0 pt-0.5">
                        <p className="break-words whitespace-pre-wrap">{e.body}</p>
                        <p className="text-xs text-muted">{name} · {when(e.createdAt)}{e.actorId ? ` · ${agent.get(e.actorId) ?? ""}` : ""}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="Pipeline">
            {actions ? (
              <div className="space-y-3">
                <div>
                  <p className={fieldLabel}>Stage</p>
                  <SelectForm action={actions.setStage} hidden={{ leadId: lead.id }} name="stage" label="Stage" value={lead.status} options={[...LEAD_STAGES]} />
                </div>
                <div>
                  <p className={fieldLabel}>Assigned agent</p>
                  <SelectForm action={actions.assignLead} hidden={{ leadId: lead.id }} name="agentId" label="Assigned agent" value={lead.agentId ?? ""}
                    options={[{ value: "", label: "Unassigned" }, ...data.agents.filter((a) => a.active || a.id === lead.agentId).map((a) => ({ value: a.id, label: a.name }))]} />
                </div>
              </div>
            ) : (
              <p>Assigned to {agent.get(lead.agentId ?? "") ?? "nobody"}. Changes are disabled in the demo.</p>
            )}
          </Panel>
          {viewing && (
            <Panel title="Viewing" action={<Badge value={viewing.status} />}>
              <p className="font-medium">{formatDate(viewing.scheduledDate ?? viewing.preferredDate)}, {viewing.scheduledTime ?? viewing.preferredTime}</p>
              <Link className={`${link} mt-1 inline-flex min-h-9 items-center`} href={`${base}/appointments?view=list`}>Manage appointments</Link>
            </Panel>
          )}
          {actions && <Panel title="Internal note">{entry("note", "Note", "Add note")}</Panel>}
          {actions && <Panel title="Contact history">{entry("contact", "What happened", "Record contact")}</Panel>}
        </div>
      </div>
    </>
  );
}
