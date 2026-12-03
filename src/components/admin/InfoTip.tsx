"use client";

import { Info } from "lucide-react";
import { useId, useRef, useState } from "react";

/** A definition on hover, focus or tap. Escape dismisses it. Shown in the top layer, so never clipped. */
export function InfoTip({ label, children }: { label: string; children: React.ReactNode }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);

  const show = () => {
    const box = trigger.current!.getBoundingClientRect();
    const element = tip.current!;
    if (!element.matches(":popover-open")) element.showPopover();
    const width = element.offsetWidth;
    element.style.left = `${Math.max(8, Math.min(box.left + box.width / 2 - width / 2, window.innerWidth - width - 8))}px`;
    element.style.top = `${box.bottom + 6}px`;
    setOpen(true);
  };
  const hide = () => {
    if (tip.current?.matches(":popover-open")) tip.current.hidePopover();
    setOpen(false);
  };

  return (
    <span className="relative z-10 inline-flex">
      <button ref={trigger} type="button" aria-label={label} aria-describedby={id} aria-expanded={open}
        onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={show}
        onKeyDown={(e) => e.key === "Escape" && hide()}
        className="-my-1 flex size-6 items-center justify-center rounded-full text-muted hover:text-ink pointer-coarse:-my-3 pointer-coarse:size-11">
        <Info aria-hidden size={14} />
      </button>
      <span ref={tip} id={id} role="tooltip" popover="manual"
        className="inset-auto m-0 w-64 max-w-[calc(100vw-1rem)] rounded-lg bg-ink px-3 py-2 text-xs leading-5 font-normal text-white shadow-lg">
        {children}
      </span>
    </span>
  );
}
