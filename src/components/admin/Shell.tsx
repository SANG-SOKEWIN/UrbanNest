"use client";

import {
  BarChart3, Bell, Building2, CalendarDays, ChevronRight, Columns3, ExternalLink, LayoutDashboard, LogOut, Menu,
  PanelLeftClose, PanelLeftOpen, Settings, Users, X, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { Avatar } from "@/components/admin/ui";
import { Wordmark } from "@/components/ui/Wordmark";

const groups: { title: string; items: [path: string, label: string, icon: LucideIcon][] }[] = [
  { title: "Workspace", items: [["", "Overview", LayoutDashboard], ["/analytics", "Analytics", BarChart3]] },
  { title: "Listings", items: [["/properties", "Properties", Building2]] },
  { title: "Sales", items: [["/leads", "Leads", Users], ["/pipeline", "Sales Pipeline", Columns3], ["/appointments", "Appointments", CalendarDays]] },
  { title: "System", items: [["/notifications", "Notifications", Bell], ["/settings", "Settings", Settings]] },
];

const KEY = "urbannest:sidebar-collapsed";
const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};
let memory = false;
const readCollapsed = () => {
  try { return window.localStorage.getItem(KEY) === "1"; } catch { return memory; }
};
const writeCollapsed = (value: boolean) => {
  memory = value;
  try { window.localStorage.setItem(KEY, value ? "1" : "0"); } catch { /* remembered for this visit only */ }
  listeners.forEach((notify) => notify());
};

interface Props {
  /** "/admin" or "/demo/admin". */
  base: string;
  user: { name: string; detail: string };
  /** Absent in the public demo, which has no session. */
  signOut?: () => Promise<void>;
  banner?: ReactNode;
  children: ReactNode;
}

const row = "relative flex min-h-9 w-full items-center gap-3 rounded-lg px-2.5 font-medium text-muted transition-colors hover:bg-canvas hover:text-ink pointer-coarse:min-h-11";

/** Visible beside a collapsed item on hover and keyboard focus. */
const Tip = ({ children }: { children: string }) => (
  <span aria-hidden className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 hidden -translate-y-1/2 rounded-md bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-white group-hover:block group-focus-visible:block">
    {children}
  </span>
);

export function Shell({ base, user, signOut, banner, children }: Props) {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const drawer = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  const all = groups.flatMap((group) => group.items);
  const section = all.find(([path]) => path && pathname.startsWith(base + path));
  const deeper = section ? pathname.slice((base + section[0]).length).split("/").filter(Boolean) : [];
  const crumbs: { label: string; href?: string }[] = [
    { label: base === "/admin" ? "Dashboard" : "Demo", href: base },
    ...(section ? [{ label: section[1], href: deeper.length ? base + section[0] : undefined }] : [{ label: "Overview" }]),
    ...(deeper.length ? [{ label: deeper[0] === "new" ? "New" : deeper.includes("preview") ? "Preview" : "Details" }] : []),
  ];

  const nav = (compact: boolean) => (
    <nav aria-label="Dashboard" className={`flex h-full flex-col px-3 pb-3 ${compact ? "" : "overflow-y-auto"}`}>
      {groups.map((group) => (
        <div key={group.title} className="mt-3 first:mt-1">
          {compact ? <hr className="mx-1 mb-3 border-border first:hidden" /> : <p className="px-2.5 pb-1 text-xs font-medium text-muted">{group.title}</p>}
          <ul className="space-y-0.5">
            {group.items.map(([path, label, Icon]) => {
              const href = base + path;
              const active = path === "" ? pathname === base : pathname.startsWith(href);
              return (
                <li key={label}>
                  <Link href={href} aria-current={active ? "page" : undefined} onClick={() => drawer.current?.close()}
                    className={`group ${row} aria-[current]:bg-soft aria-[current]:text-primary ${compact ? "justify-center px-0" : ""}`}>
                    <Icon aria-hidden size={18} strokeWidth={1.75} className="shrink-0" />
                    <span className={compact ? "sr-only" : "truncate"}>{label}</span>
                    {compact && <Tip>{label}</Tip>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="mt-auto space-y-0.5 border-t border-border pt-3">
        <Link href="/" className={`group ${row} ${compact ? "justify-center px-0" : ""}`}>
          <ExternalLink aria-hidden size={18} strokeWidth={1.75} className="shrink-0" />
          <span className={compact ? "sr-only" : ""}>Back to website</span>
          {compact && <Tip>Back to website</Tip>}
        </Link>
        <div className={`flex items-center gap-2.5 py-2 ${compact ? "justify-center" : "px-1.5"}`}>
          <Avatar name={user.name} />
          <p className={`min-w-0 leading-4 ${compact ? "sr-only" : ""}`}>
            <span className="block truncate font-medium text-ink">{user.name}</span>
            <span className="block truncate text-xs text-muted">{user.detail}</span>
          </p>
        </div>
        {signOut && (
          <form action={signOut}>
            <button type="submit" className={`group ${row} ${compact ? "justify-center px-0" : ""}`}>
              <LogOut aria-hidden size={18} strokeWidth={1.75} className="shrink-0" />
              <span className={compact ? "sr-only" : ""}>Sign out</span>
              {compact && <Tip>Sign out</Tip>}
            </button>
          </form>
        )}
      </div>
    </nav>
  );

  const brand = (compact: boolean) => (
    <Link href={base} aria-label="UrbanNest dashboard home" className="rounded-md">
      {compact ? <span className="font-serif text-xl font-semibold text-primary">UN</span> : <span className="block scale-[0.82] origin-left"><Wordmark /></span>}
    </Link>
  );

  return (
    <div className="flex min-h-dvh">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:shadow">Skip to content</a>
      <aside className={`sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r border-border bg-card lg:flex ${collapsed ? "w-[4.25rem]" : "w-60"}`}>
        <div className={`flex h-16 shrink-0 items-center ${collapsed ? "justify-center" : "px-5"}`}>{brand(collapsed)}</div>
        <div className="min-h-0 flex-1">{nav(collapsed)}</div>
      </aside>

      <dialog ref={drawer} aria-label="Dashboard menu" className="drawer m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-card p-0 text-ink shadow-xl backdrop:bg-ink/40"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="flex h-full flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between pr-2 pl-5">
            {brand(false)}
            <button ref={closeButton} type="button" aria-label="Close menu" className="flex size-11 items-center justify-center rounded-lg hover:bg-soft" onClick={() => drawer.current?.close()}><X aria-hidden size={20} /></button>
          </div>
          <div className="min-h-0 flex-1">{nav(false)}</div>
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        {banner && <aside aria-label="Notice">{banner}</aside>}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card/95 px-3 backdrop-blur-sm sm:px-5">
          <button type="button" aria-label="Open dashboard menu" className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-soft lg:hidden" onClick={() => {
            drawer.current?.showModal();
            closeButton.current?.focus();
          }}>
            <Menu aria-hidden size={20} />
          </button>
          <button type="button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} onClick={() => writeCollapsed(!collapsed)}
            className="hidden size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft hover:text-ink lg:flex">
            {collapsed ? <PanelLeftOpen aria-hidden size={18} /> : <PanelLeftClose aria-hidden size={18} />}
          </button>
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex items-center gap-1.5 text-muted">
              {crumbs.map((crumb, i) => (
                <li key={`${crumb.label}-${i}`} className={`flex items-center gap-1.5 ${i === 0 && crumbs.length > 2 ? "max-sm:hidden" : ""}`}>
                  {i > 0 && <ChevronRight aria-hidden size={14} />}
                  {crumb.href && i < crumbs.length - 1
                    ? <Link href={crumb.href} className="inline-flex min-h-9 items-center rounded hover:text-ink">{crumb.label}</Link>
                    : <span aria-current={i === crumbs.length - 1 ? "page" : undefined} className="truncate font-medium text-ink">{crumb.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
          <p className="flex shrink-0 items-center gap-2">
            <span className="hidden text-muted sm:inline"><span className="sr-only">{signOut ? "Signed in as " : "Viewing as "}</span>{user.name}</span>
            <Avatar name={user.name} />
          </p>
        </header>
        <main id="content" className="mx-auto w-full max-w-[90rem] min-w-0 flex-1 px-4 py-5 sm:px-6 lg:py-6">{children}</main>
      </div>
    </div>
  );
}
