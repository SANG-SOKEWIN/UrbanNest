import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LeadDetail } from "@/components/admin/views/LeadDetail";
import { requireAdmin } from "@/lib/admin/auth";
import { addEntry, assignLead, setStage } from "@/lib/admin/crm-actions";
import { loadDataset } from "@/lib/admin/data";
import { loadEvents } from "@/lib/admin/events";

export const metadata: Metadata = { title: "Lead" };

export default async function Page({ params }: PageProps<"/admin/leads/[id]">) {
  const admin = await requireAdmin();
  const data = await loadDataset(admin);
  const { id } = await params;
  const lead = data.leads.find((l) => l.id === id);
  if (!lead) notFound();
  return <LeadDetail data={data} lead={lead} events={await loadEvents(admin, lead.id)} base="/admin" actions={{ setStage, assignLead, addEntry }} />;
}
