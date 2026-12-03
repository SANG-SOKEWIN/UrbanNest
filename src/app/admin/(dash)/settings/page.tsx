import type { Metadata } from "next";
import { Submit } from "@/components/admin/controls";
import { input, PageHeader, Panel, primary, Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { addAgent, setAgentActive } from "@/lib/admin/crm-actions";

export const metadata: Metadata = { title: "Settings" };

export default async function Page({ searchParams }: PageProps<"/admin/settings">) {
  const admin = await requireAdmin();
  const { data, error } = await admin.db.from("agent_profiles").select("id, full_name, email, is_active, user_id").order("full_name");
  if (error) throw new Error(`Could not load agents (${error.code})`);
  const problem = (await searchParams).error;
  // Only whether each feature is configured is shown, never a value.
  const configured: [string, boolean][] = [
    ["Tester access code", Boolean(process.env.ENQUIRY_ACCESS_CODE)],
    ["Telegram alerts", process.env.TELEGRAM_NOTIFICATIONS_ENABLED === "true" && Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID)],
    ["Secret key for retrying alerts", Boolean(process.env.SUPABASE_SECRET_KEY)],
  ];

  return (
    <>
      <PageHeader title="Settings" description={`Signed in as ${admin.email}`} />
      <div className="space-y-4">
        <Panel title="Agents">
          <p className="mb-3 text-sm text-stone">Agents can be assigned to enquiries. Adding one here does not create a login; administrators are created with the setup script.</p>
          <Table label="Agents" head={["Name", "Email", "Access", "Status", <span key="a" className="sr-only">Actions</span>]}>
            {data.map((a) => (
              <tr key={a.id}>
                <td className="font-semibold">{a.full_name}</td>
                <td>{a.email}</td>
                <td>{a.user_id ? "Can sign in" : "Assignment only"}</td>
                <td>{a.is_active ? "Active" : "Inactive"}</td>
                <td>
                  {a.id !== admin.agentId && (
                    <form action={setAgentActive}>
                      <input type="hidden" name="agentId" value={a.id} />
                      <input type="hidden" name="active" value={String(!a.is_active)} />
                      <Submit>{a.is_active ? "Deactivate" : "Activate"}</Submit>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </Table>
          <form action={addAgent} className="mt-4 flex flex-wrap items-end gap-3">
            <label className="flex-1 text-sm font-semibold">Name<input name="name" required maxLength={120} className={`${input} mt-1`} /></label>
            <label className="flex-1 text-sm font-semibold">Email<input name="email" type="email" required maxLength={254} className={`${input} mt-1`} /></label>
            <Submit className={primary}>Add agent</Submit>
          </form>
          <p role="alert" className="mt-2 text-sm text-red-800">
            {problem === "duplicate" ? "An agent with that email already exists." : problem ? "Enter a name and a valid email." : ""}
          </p>
        </Panel>
        <Panel title="Automation">
          <dl className="divide-y divide-line text-sm">
            {configured.map(([label, on]) => (
              <div key={label} className="flex justify-between gap-3 py-2"><dt>{label}</dt><dd className="font-semibold">{on ? "Configured" : "Not configured"}</dd></div>
            ))}
          </dl>
        </Panel>
      </div>
    </>
  );
}
