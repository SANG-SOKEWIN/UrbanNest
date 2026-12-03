import { X } from "lucide-react";
import Link from "next/link";
import type { Ref } from "react";
import { Wordmark } from "@/components/ui/Wordmark";
import { site } from "@/data/site";

/** A native modal dialog provides focus trapping, Escape to close and an inert background. */
interface Props {
  ref: Ref<HTMLDialogElement>;
  active: string;
  savedCount: number;
}

export function MobileMenu({ ref, active, savedCount }: Props) {
  const close = (el: HTMLElement) => el.closest("dialog")?.close();

  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      className="m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-forest-deep text-ivory text-shadow-none"
    >
      <div className="container-page flex h-header items-center justify-between">
        <Wordmark />
        <button type="button" className="-mr-3 flex size-12 items-center justify-center" aria-label="Close menu" onClick={(e) => close(e.currentTarget)}>
          <X aria-hidden size={28} />
        </button>
      </div>
      <nav aria-label="Mobile" className="container-page mt-6 flex flex-col">
        {[
          ...site.nav,
          { id: "favorites", label: `Saved homes (${savedCount})`, href: "/favorites" },
          { id: "contact", label: "Speak to us", href: "/#contact" },
        ].map((item) => (
          <Link
            key={item.id}
            aria-current={active === item.id ? "page" : undefined}
            href={item.href}
            onClick={(e) => close(e.currentTarget)}
            className="border-b border-ivory/20 py-5 font-serif text-3xl aria-[current]:italic aria-[current]:underline aria-[current]:underline-offset-8"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </dialog>
  );
}
