import Link from "next/link";
import { Submit, type Action } from "@/components/admin/controls";
import { Badge, Empty, link, PageHeader, Table, when } from "@/components/admin/ui";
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
      <p role="status" className="mb-3 text-sm font-semibold text-forest empty:hidden">{RESULTS[params.result ?? ""] ?? ""}</p>
      {rows.length === 0 ? <Empty>No notifications yet.</Empty> : (
        <Table label="Notifications" head={["Notification", "Lead", "Type", "Status", "Attempts", "Last attempt", "Error", <span key="a" className="sr-only">Actions</span>]}>
          {rows.map((n) => {
            const item = lead.get(n.leadId ?? "");
            return (
              <tr key={n.id}>
                <td className="font-mono text-xs" title={n.id}>{n.id.slice(0, 8)}</td>
                <td>{item ? <Link className={`${link} whitespace-nowrap`} href={`${base}/leads/${item.id}`}>{item.reference}</Link> : "—"}</td>
                <td>{TYPES[n.type] ?? n.type}</td>
                <td><Badge value={n.status} /></td>
                <td className="tabular-nums">{n.attempts}</td>
                <td>{when(n.attemptedAt)}</td>
                <td className="max-w-52 break-words">{n.error ?? "—"}</td>
                <td>
                  {retry && n.status !== "sent" && (n.attempts < maxAttempts ? (
                    <form action={retry}>
                      <input type="hidden" name="notificationId" value={n.id} />
                      <Submit label={`Retry alert for ${item?.reference}`}>Retry</Submit>
                    </form>
                  ) : <span className="text-stone">Limit reached</span>)}
                </td>
              </tr>
            );
          })}
        </Table>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex justify-between text-sm">
          {page > 1 ? <Link className={link} href={`${base}/notifications${query(params, { page: String(page - 1), result: undefined })}`}>Previous</Link> : <span />}
          <span>Page {page} of {pages}</span>
          {page < pages ? <Link className={link} href={`${base}/notifications${query(params, { page: String(page + 1), result: undefined })}`}>Next</Link> : <span />}
        </nav>
      )}
    </>
  );
}
