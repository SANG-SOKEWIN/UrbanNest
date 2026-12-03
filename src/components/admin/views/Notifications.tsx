import { Bell, CircleAlert, CircleCheck, Clock, RotateCw } from "lucide-react";
import Link from "next/link";
import { Submit, type Action } from "@/components/admin/controls";
import { Badge, card, Empty, link, PageHeader, Pagination, Stat, Table, when } from "@/components/admin/ui";
import { paginate, query, type Params } from "@/lib/admin/filters";
import type { Dataset } from "@/lib/admin/types";

const TYPES: Record<string, string> = { new_property_enquiry: "Property enquiry", new_consultation: "Consultation", new_viewing_request: "Viewing request" };
const RESULTS: Record<string, string> = {
  sent: "The alert was sent.",
  failed: "The alert failed again. See the error below.",
  skipped: "Nothing was sent: it was already sent, is being sent, has reached the attempt limit, or Telegram is not configured.",
};

export function Notifications({ data, base, params, retry, maxAttempts }: { data: Dataset; base: string; params: Params; retry?: Action; maxAttempts: number }) {
  const lead = new Map(data.leads.map((l) => [l.id, l]));
  const { rows, page, pages, total } = paginate(data.notifications, params.page);

  return (
    <>
      <PageHeader title="Notifications" description={`${total} Telegram alerts. Failed and unsent alerts can be retried up to ${maxAttempts} attempts.`} />
      <p role="status" className="mb-3 rounded-lg bg-info-soft px-3 py-2 font-medium text-info empty:hidden">{RESULTS[params.result ?? ""] ?? ""}</p>
      <dl className="mb-3 grid gap-3 sm:grid-cols-3">
        <Stat label="Sent" icon={CircleCheck} value={data.notifications.filter((n) => n.status === "sent").length} />
        <Stat label="Failed" icon={CircleAlert} value={data.notifications.filter((n) => n.status === "failed").length} />
        <Stat label="Waiting" icon={Clock} value={data.notifications.filter((n) => n.status === "pending").length} />
      </dl>
      {rows.length === 0 ? <div className={card}><Empty icon={Bell}>No notifications yet.</Empty></div> : (
        <Table label="Notifications" head={["Notification", "Lead", "Type", "Status", "Attempts", "Last attempt", "Error", <span key="a" className="sr-only">Actions</span>]}>
          {rows.map((n) => {
            const item = lead.get(n.leadId ?? "");
            return (
              <tr key={n.id}>
                <td className="font-mono text-xs text-muted" title={n.id}>{n.id.slice(0, 8)}</td>
                <td>{item ? <Link className={`${link} whitespace-nowrap`} href={`${base}/leads/${item.id}`}>{item.reference}</Link> : "—"}</td>
                <td>{TYPES[n.type] ?? n.type}</td>
                <td><Badge value={n.status} /></td>
                <td className="tabular-nums">{n.attempts}</td>
                <td>{when(n.attemptedAt)}</td>
                <td className={`max-w-56 text-[0.8125rem] break-words ${n.error ? "text-danger" : "text-muted"}`}>{n.error ?? "—"}</td>
                <td>
                  {retry && n.status !== "sent" && (n.attempts < maxAttempts ? (
                    <form action={retry}>
                      <input type="hidden" name="notificationId" value={n.id} />
                      <Submit label={`Retry alert for ${item?.reference}`}><RotateCw aria-hidden size={14} />Retry</Submit>
                    </form>
                  ) : <span className="whitespace-nowrap text-muted">Limit reached</span>)}
                </td>
              </tr>
            );
          })}
        </Table>
      )}
      {total > 0 && <Pagination page={page} pages={pages} total={total} noun="alerts" href={(p) => `${base}/notifications${query(params, { page: String(p), result: undefined })}`} />}
    </>
  );
}
