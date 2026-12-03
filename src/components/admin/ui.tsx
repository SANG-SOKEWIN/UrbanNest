/** Dashboard building blocks. Presentation only: no data access. */
import { Inbox, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { InfoTip } from "@/components/admin/InfoTip";
import type { Delivery, LeadStage, Publication, ViewingStatus } from "@/lib/admin/types";
import type { Availability } from "@/types/property";

// Comfortable on a pointer, larger on touch screens.
const control = "min-h-10 pointer-coarse:min-h-11 rounded-lg text-sm";
const action = `${control} inline-flex items-center justify-center gap-2 px-3.5 font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50`;

export const input = `${control} w-full border border-control bg-card px-3 text-ink placeholder:text-muted hover:border-primary`;
export const button = `${action} border border-border bg-card text-ink shadow-xs hover:bg-canvas hover:border-control`;
export const primary = `${action} on-dark bg-primary text-white shadow-xs hover:bg-primary-strong`;
export const ghost = `${action} text-muted hover:bg-soft hover:text-ink`;
export const link = "font-medium text-primary underline-offset-4 hover:underline";
export const fieldLabel = "mb-1.5 block text-[0.8125rem] font-medium text-ink";
export const card = "rounded-[10px] border border-border bg-card shadow-[0_1px_2px_rgb(23_34_28/0.05)]";

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl leading-8 break-words">{title}</h1>
        {description && <p className="mt-0.5 max-w-2xl text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Panel({ title, description, info, action: aside, children, className = "", flush }: {
  title?: string;
  description?: string;
  info?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** No body padding, for lists that draw their own rows. */
  flush?: boolean;
}) {
  return (
    <section className={`${card} min-w-0 ${className}`}>
      {title && (
        <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
          <div className="min-w-0">
            <h2 className="flex items-center gap-1 text-[0.9375rem] leading-6">{title}{info && <InfoTip label={`About ${title}`}>{info}</InfoTip>}</h2>
            {description && <p className="text-[0.8125rem] text-muted">{description}</p>}
          </div>
          {aside}
        </div>
      )}
      <div className={flush ? "pt-2 pb-1" : "p-4 sm:p-5"}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint, info, icon: Icon, href }: {
  label: string;
  value: ReactNode;
  /** One short line of context. */
  hint?: ReactNode;
  /** Longer definition, shown on demand. */
  info?: string;
  icon?: LucideIcon;
  href?: string;
}) {
  return (
    <div className={`${card} relative p-4 ${href ? "transition-colors hover:border-control" : ""}`}>
      <dt className="flex items-center justify-between gap-2 text-[0.8125rem] font-medium text-muted">
        <span className="flex items-center gap-1">
          {href ? <Link href={href} className="after:absolute after:inset-0 after:rounded-[10px]">{label}</Link> : label}
          {info && <InfoTip label={`How ${label} is calculated`}>{info}</InfoTip>}
        </span>
        {Icon && <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-soft text-primary"><Icon aria-hidden size={16} /></span>}
      </dt>
      <dd className="mt-1 text-[1.75rem] leading-9 font-semibold tracking-tight tabular-nums">{value}</dd>
      {hint && <dd className="mt-0.5 text-[0.8125rem] text-muted">{hint}</dd>}
    </div>
  );
}

export function Empty({ children, icon: Icon = Inbox }: { children: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-muted">
      <span className="flex size-10 items-center justify-center rounded-full bg-soft text-primary"><Icon aria-hidden size={18} /></span>
      <p>{children}</p>
    </div>
  );
}

const tones = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  neutral: "bg-[#eef1ef] text-[#4c5750]",
  primary: "bg-soft text-primary",
};

const badges: Record<LeadStage | ViewingStatus | Publication | Delivery | Availability, [keyof typeof tones, string]> = {
  new: ["info", "New"], contacted: ["primary", "Contacted"], viewing_scheduled: ["primary", "Viewing Scheduled"], negotiating: ["warning", "Negotiating"],
  closed: ["success", "Closed"], lost: ["neutral", "Lost"], pending: ["warning", "Pending"], confirmed: ["success", "Confirmed"],
  completed: ["neutral", "Completed"], cancelled: ["neutral", "Cancelled"], draft: ["warning", "Draft"], published: ["success", "Published"],
  archived: ["neutral", "Archived"], sent: ["success", "Sent"], failed: ["danger", "Failed"], available: ["success", "Available"],
  "under-offer": ["warning", "Under offer"], unavailable: ["neutral", "Unavailable"],
};

/** Colour is never the only signal: every badge carries its word. */
export function Badge({ value }: { value: keyof typeof badges }) {
  const [tone, label] = badges[value];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]}`}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />{label}
    </span>
  );
}

export function Avatar({ name, small }: { name: string; small?: boolean }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(-2).map((part) => part[0]?.toUpperCase()).join("");
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full bg-soft font-semibold text-primary ${small ? "size-6 text-[0.625rem]" : "size-9 text-xs"}`}>
      {initials || "–"}
    </span>
  );
}

/** Scrolls sideways inside its own box on narrow screens, never the whole page. */
export function Table({ label, head, children }: { label: string; head: ReactNode[]; children: ReactNode }) {
  return (
    <div className={`${card} relative overflow-x-auto`} role="region" aria-label={label} tabIndex={0}>
      <table className="w-full min-w-[44rem] text-left">
        <caption className="sr-only">{label}</caption>
        <thead className="border-b border-border text-xs text-muted">
          <tr>{head.map((cell, i) => <th key={i} scope="col" className="h-10 px-4 font-medium whitespace-nowrap">{cell}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle [&_tr]:transition-colors [&_tr:hover]:bg-canvas">{children}</tbody>
      </table>
    </div>
  );
}

export function Pagination({ page, pages, total, noun, href }: { page: number; pages: number; total: number; noun: string; href: (page: number) => string }) {
  return (
    <nav aria-label="Pages" className="mt-3 flex flex-wrap items-center justify-between gap-3 text-muted">
      <p className="tabular-nums">{total} {noun} · Page {page} of {pages}</p>
      <div className="flex gap-2">
        {page > 1 ? <Link className={button} href={href(page - 1)}>Previous</Link> : <span aria-disabled className={`${button} opacity-50`}>Previous</span>}
        {page < pages ? <Link className={button} href={href(page + 1)}>Next</Link> : <span aria-disabled className={`${button} opacity-50`}>Next</span>}
      </div>
    </nav>
  );
}

const dateTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Phnom_Penh", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
/** Timestamps are always shown in Cambodia time. */
export const when = (iso: string | null) => (iso ? dateTime.format(new Date(iso)) : "—");

const shortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const shortDate = (date: string) => shortDay.format(new Date(`${date}T00:00:00Z`));
