import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/ui/Wordmark";
import { site } from "@/data/site";
import { propertiesHref } from "@/lib/search";
import { LOCATIONS } from "@/types/property";

const linkClass = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="eyebrow font-sans text-brass">{title}</h2>
      <ul className="mt-3 text-base">{children}</ul>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="bg-charcoal text-ivory">
      <div className="container-page grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.4fr]">
        <div>
          <Wordmark />
          <p className="mt-6 max-w-xs text-base leading-7 text-ivory/80">
            Homes to buy and rent in Phnom Penh, Siem Reap, Kampot and Sihanoukville.
          </p>
        </div>
        <Column title="Explore">
          {site.nav.map((item) => (
            <li key={item.id}><Link href={item.href} className={linkClass}>{item.label}</Link></li>
          ))}
          <li><Link href="/favorites" className={linkClass}>Saved homes</Link></li>
        </Column>
        <Column title="Locations">
          {LOCATIONS.map((name) => (
            <li key={name}><Link href={propertiesHref({ location: name })} className={linkClass}>{name}</Link></li>
          ))}
        </Column>
        <Column title="Contact">
          <li className="flex min-h-11 items-center break-all text-ivory/80">{site.email} (fictional)</li>
          <li className="flex min-h-11 items-center text-ivory/80">Phnom Penh, Cambodia</li>
          <li><Link href="/credits" className={linkClass}>Image credits</Link></li>
          <li><Link href="/privacy" className={linkClass}>Privacy notice</Link></li>
          <li><Link href="/demo/admin" prefetch={false} className={linkClass}>CRM demo</Link></li>
        </Column>
      </div>
      <div className="border-t border-ivory/20">
        <p className="container-page py-7 text-[0.9375rem] leading-7 text-ivory/85">
          <strong className="text-ivory">Fictional portfolio demonstration.</strong> UrbanNest Cambodia is not a real
          agency. Its listings, prices, services and contact details are invented.
        </p>
      </div>
    </footer>
  );
}
