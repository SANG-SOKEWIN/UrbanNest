"use client";

import {
  BarChart3, Bell, Building2, CalendarDays, Columns3, ExternalLink, LayoutDashboard, LogOut, Menu,
  PanelLeftClose, PanelLeftOpen, Settings, Users, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { Wordmark } from "@/components/ui/Wordmark";

const items = [
  ["", "Overview", LayoutDashboard], ["/properties", "Properties", Building2], ["/leads", "Leads", Users],
  ["/pipeline", "Sales Pipeline", Columns3], ["/appointments", "Appointments", CalendarDays],
  ["/notifications", "Notifications", Bell], ["/analytics", "Analytics", BarChart3], ["/settings", "Settings", Settings],
] as const;

interface Props {
  /** "/admin" or "/demo/admin". */
  base: string;
  user: string;
  /** Absent in the public demo, which has no session. */
  signOut?: () => Promise<void>;
  banner?: ReactNode;
  children: ReactNode;
}

const row = "flex min-h-11 w-full items-center gap-3 px-4 text-sm font-semibold hover:bg-ivory/10";

export function Shell({ base, user, signOut, banner, children }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  const nav = (compact: boolean) => (
    <nav aria-label="Dashboard" className="flex h-full flex-col overflow-y-auto py-2">
      {items.map(([path, label, Icon]) => {
        const href = base + path;
        const active = path === "" ? pathname === base : pathname.startsWith(href);
        return (
          <Link key={label} href={href} title={compact ? label : undefined} aria-current={active ? "page" : undefined} onClick={() => drawer.current?.close()}
            className={`${row} aria-[current]:bg-ivory aria-[current]:text-forest-deep ${compact ? "justify-center px-0" : ""}`}>
            <Icon aria-hidden size={19} /><span className={compact ? "sr-only" : ""}>{label}</span>
          </Link>
        );
      })}
      <div className="mt-auto border-t border-ivory/20 pt-2">
        <Link href="/" className={`${row} ${compact ? "justify-center px-0" : ""}`}>
          <ExternalLink aria-hidden size={19} /><span className={compact ? "sr-only" : ""}>Back to website</span>
        </Link>
        {signOut && (
          <form action={signOut}>
            <button type="submit" className={`${row} ${compact ? "justify-center px-0" : ""}`}>
              <LogOut aria-hidden size={19} /><span className={compact ? "sr-only" : ""}>Sign out</span>
            </button>
          </form>
        )}
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-dvh">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ivory focus:px-3 focus:py-2">Skip to content</a>
      <aside className={`sticky top-0 hidden h-dvh shrink-0 flex-col bg-forest-deep text-ivory lg:flex ${collapsed ? "w-16" : "w-60"}`}>
        <div className={`flex min-h-20 items-center ${collapsed ? "justify-center" : "justify-between pl-4"}`}>
          {!collapsed && <Link href={base}><Wordmark /></Link>}
          <button type="button" className="flex size-12 items-center justify-center" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <PanelLeftOpen aria-hidden size={20} /> : <PanelLeftClose aria-hidden size={20} />}
          </button>
        </div>
        <div className="min-h-0 flex-1">{nav(collapsed)}</div>
      </aside>

      <dialog ref={drawer} aria-label="Dashboard menu" className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-forest-deep p-0 text-ivory backdrop:bg-black/50"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="flex h-full flex-col">
          <div className="flex min-h-20 items-center justify-between pl-4">
            <Wordmark />
            <button type="button" aria-label="Close menu" className="flex size-12 items-center justify-center" onClick={() => drawer.current?.close()}><X aria-hidden /></button>
          </div>
          <div className="min-h-0 flex-1">{nav(false)}</div>
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        {banner && <aside aria-label="Notice">{banner}</aside>}
        <header className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 lg:px-8">
          <button type="button" aria-label="Open dashboard menu" className="-ml-2 flex size-11 items-center justify-center lg:invisible" onClick={() => drawer.current?.showModal()}><Menu aria-hidden /></button>
          <p className="truncate text-sm text-stone">{user}</p>
        </header>
        <main id="content" className="min-w-0 flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
