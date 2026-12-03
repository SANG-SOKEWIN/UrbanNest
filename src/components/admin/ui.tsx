/** Building blocks for the dashboard: denser and plainer than the public site. */
import type { ReactNode } from "react";
import type { Delivery, LeadStage, Publication, ViewingStatus } from "@/lib/admin/types";
import type { Availability } from "@/types/property";

export const input = "min-h-11 w-full border border-line bg-white px-3 text-sm hover:border-forest";
export const button = "inline-flex min-h-11 items-center justify-center gap-2 border border-forest px-4 text-sm font-semibold text-forest hover:bg-forest/5 disabled:cursor-not-allowed disabled:opacity-50";
export const primary = "inline-flex min-h-11 items-center justify-center gap-2 bg-forest px-4 text-sm font-semibold text-ivory hover:bg-forest-deep disabled:cursor-not-allowed disabled:opacity-50";
export const link = "font-semibold text-forest underline-offset-4 hover:underline";

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-4xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-stone">{description}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </header>
  );
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 border border-line bg-white ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 className="text-xl font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div className="border border-line bg-white p-4">
      <dt className="text-xs font-bold tracking-wide text-stone uppercase">{label}</dt>
      <dd className="mt-2 text-3xl font-bold text-forest tabular-nums">{value}</dd>
      {note && <dd className="mt-1 text-xs leading-5 text-stone">{note}</dd>}
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-8 text-center text-sm text-stone">{children}</p>;

const tones = {
  strong: "bg-forest text-ivory",
  soft: "bg-forest/10 text-forest",
  wait: "bg-sand text-charcoal",
  muted: "bg-charcoal/8 text-stone",
  bad: "bg-red-800/10 text-red-900",
};

const badge: Record<LeadStage | ViewingStatus | Publication | Delivery | Availability, [keyof typeof tones, string]> = {
  new: ["wait", "New"], contacted: ["soft", "Contacted"], viewing_scheduled: ["soft", "Viewing Scheduled"], negotiating: ["soft", "Negotiating"],
  closed: ["strong", "Closed"], lost: ["muted", "Lost"], pending: ["wait", "Pending"], confirmed: ["strong", "Confirmed"],
  completed: ["soft", "Completed"], cancelled: ["muted", "Cancelled"], draft: ["wait", "Draft"], published: ["strong", "Published"],
  archived: ["muted", "Archived"], sent: ["soft", "Sent"], failed: ["bad", "Failed"], available: ["soft", "Available"],
  "under-offer": ["wait", "Under offer"], unavailable: ["muted", "Unavailable"],
};

export function Badge({ value }: { value: keyof typeof badge }) {
  const [tone, label] = badge[value];
  return <span className={`inline-block px-2 py-1 text-xs font-bold whitespace-nowrap ${tones[tone]}`}>{label}</span>;
}

/** Scrolls sideways inside its own box on narrow screens, never the whole page. */
export function Table({ label, head, children }: { label: string; head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="relative overflow-x-auto border border-line bg-white" role="region" aria-label={label} tabIndex={0}>
      <table className="w-full min-w-[40rem] text-left text-sm">
        <caption className="sr-only">{label}</caption>
        <thead className="border-b border-line bg-sand/60 text-xs tracking-wide text-stone uppercase">
          <tr>{head.map((cell, i) => <th key={i} scope="col" className="px-3 py-3 font-bold">{cell}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line [&_td]:px-3 [&_td]:py-3 [&_td]:align-top">{children}</tbody>
      </table>
    </div>
  );
}

const dateTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Phnom_Penh", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
/** Timestamps are always shown in Cambodia time. */
export const when = (iso: string | null) => (iso ? dateTime.format(new Date(iso)) : "—");
