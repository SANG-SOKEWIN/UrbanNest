import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { Analytics } from "@/components/admin/views/Analytics";
import { Appointments } from "@/components/admin/views/Appointments";
import { LeadDetail } from "@/components/admin/views/LeadDetail";
import { Leads } from "@/components/admin/views/Leads";
import { Notifications } from "@/components/admin/views/Notifications";
import { Overview } from "@/components/admin/views/Overview";
import { Pipeline } from "@/components/admin/views/Pipeline";
import { Properties } from "@/components/admin/views/Properties";
import { toParams } from "@/lib/admin/filters";
import { demoData, demoEvents } from "@/lib/demo/data";

const base = "/demo/admin";

/** The same views as the real dashboard, given fictional data and no actions. */
export default async function DemoPage({ params, searchParams }: PageProps<"/demo/admin/[[...path]]">) {
  await connection(); // dates are relative to today
  const [section = "", id, extra] = (await params).path ?? [];
  const query = toParams(await searchParams);
  const data = demoData();

  if (extra || (id && section !== "leads")) notFound();
  switch (section) {
    case "": return <Overview data={data} base={base} readOnly />;
    case "properties": return <Properties data={data} base={base} params={query} readOnly />;
    case "pipeline": return <Pipeline data={data} base={base} params={query} />;
    case "appointments": return <Appointments data={data} base={base} params={query} />;
    case "notifications": return <Notifications data={data} base={base} params={query} maxAttempts={5} />;
    case "analytics": return <Analytics data={data} base={base} params={query} />;
    case "settings": return (
      <>
        <PageHeader title="Settings" />
        <Panel><p className="text-sm">Agent and automation settings are available only to signed-in administrators.</p></Panel>
      </>
    );
    case "leads": {
      if (!id) return <Leads data={data} base={base} params={query} />;
      const lead = data.leads.find((l) => l.id === id);
      if (!lead) notFound();
      return <LeadDetail data={data} lead={lead} events={demoEvents(lead)} base={base} />;
    }
    default: notFound();
  }
}
