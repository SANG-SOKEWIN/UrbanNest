"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";
import { useId, useRef } from "react";

/** Links for one table row. A native popover: light dismiss, Escape and focus return. */
export function RowMenu({ label, items }: { label: string; items: { href: string; text: string }[] }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button ref={trigger} type="button" popoverTarget={id} aria-label={label}
        className="ml-auto flex size-9 items-center justify-center rounded-lg text-muted hover:bg-soft hover:text-ink pointer-coarse:size-11">
        <Ellipsis aria-hidden size={18} />
      </button>
      <ul id={id} popover="auto"
        onToggle={(e) => {
          if (e.newState !== "open") return;
          const box = trigger.current!.getBoundingClientRect();
          const menu = e.currentTarget;
          const above = box.bottom + menu.offsetHeight + 12 > window.innerHeight;
          menu.style.top = `${above ? box.top - menu.offsetHeight - 4 : box.bottom + 4}px`;
          menu.style.left = `${Math.max(8, box.right - menu.offsetWidth)}px`;
        }}
        className="inset-auto m-0 min-w-44 rounded-lg border border-border bg-card p-1 text-ink shadow-lg">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="flex min-h-10 items-center rounded-md px-3 hover:bg-soft">{item.text}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
