"use client";

import { Heart, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useFavorites } from "@/components/favorites/useFavorites";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { ButtonLink } from "@/components/ui/Button";
import { Wordmark } from "@/components/ui/Wordmark";
import { site } from "@/data/site";
import { useActiveSection } from "@/hooks/useActiveSection";

const sectionIds = [...site.nav.map((item) => item.id), "contact"];

export function Header() {
  const menu = useRef<HTMLDialogElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === "/";
  const section = useActiveSection(sectionIds, isHome);
  const active = pathname.startsWith("/properties") ? "properties" : pathname === "/favorites" ? "favorites" : section;
  const current = isHome ? ("location" as const) : ("page" as const);
  const { ids } = useFavorites();
  const savedLink = (className: string) => (
    <Link
      href="/favorites"
      aria-label={`Saved homes: ${ids.length}`}
      aria-current={active === "favorites" ? "page" : undefined}
      className={`relative h-12 min-w-12 items-center justify-center gap-1.5 text-sm font-bold aria-[current]:underline aria-[current]:underline-offset-8 ${className}`}
    >
      <Heart aria-hidden size={24} className={ids.length > 0 ? "fill-current" : ""} />
      {ids.length > 0 && <span data-testid="saved-count">{ids.length}</span>}
    </Link>
  );
  const solid = scrolled || !isHome;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu if the window grows to the desktop layout.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onChange = () => desktop.matches && menu.current?.close();
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300 ${
        solid ? "border-line bg-ivory text-charcoal" : "border-white/30 text-white text-shadow-sm"
      }`}
    >
      <div className="container-page flex h-[calc(var(--spacing-header)-1px)] items-center justify-between">
        <Link href="/" className="flex min-h-12 items-center"><Wordmark /><span className="sr-only"> home</span></Link>
        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex xl:gap-10">
          {site.nav.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={active === item.id ? current : undefined}
              className="relative flex min-h-11 items-center text-[0.8125rem] font-bold tracking-[0.14em] uppercase after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-current after:transition-transform hover:after:scale-x-100 aria-[current]:after:scale-x-100"
            >
              {item.label}
            </Link>
          ))}
          {savedLink("flex")}
          <ButtonLink href="/#contact" variant="outline">Speak to us</ButtonLink>
        </nav>
        <div className="flex items-center gap-1 lg:hidden">
          {savedLink("flex")}
          <button type="button" className="-mr-3 flex size-12 items-center justify-center" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
          <Menu aria-hidden size={28} />
        </button>
        </div>
      </div>
      <MobileMenu ref={menu} active={active} savedCount={ids.length} />
    </header>
  );
}
