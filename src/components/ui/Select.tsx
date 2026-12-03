"use client";

import { Check, ChevronDown } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

export interface SelectOption {
  value: string;
  label: string;
  /** Options sharing a group are listed under that heading. Keep them adjacent. */
  group?: string;
}

interface Props {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  className?: string;
  labelClassName?: string;
  /** Styles the closed control. The panel inherits `textClassName` so both match. */
  triggerClassName?: string;
  textClassName?: string;
  chevronClassName?: string;
}

const GAP = 4;
const EDGE = 8;
const MAX_HEIGHT = 320;
/** A list opens upwards only if it cannot get this much room below, even by scrolling. */
const MIN_HEIGHT = 168;

/**
 * Chooses the direction for a newly opened list. Lists belong below their field, so when
 * space is short the page (or surrounding dialog) is scrolled to make room first.
 */
function makeRoom(trigger: HTMLElement, wanted: number) {
  const box = trigger.getBoundingClientRect();
  const below = window.innerHeight - box.bottom - GAP - EDGE;
  if (below >= wanted) return false;

  const dialog = trigger.closest("dialog");
  const scroller = dialog ?? document.documentElement;
  // The field must stay clear of the fixed page header or the dialog's title bar.
  const ceiling = (dialog ? dialog.getBoundingClientRect().top : 0) + (document.querySelector("header")?.offsetHeight ?? 0);
  const scrollable = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
  const shift = Math.max(0, Math.min(wanted - below, scrollable, box.top - ceiling - EDGE));

  const up = below + shift < Math.min(wanted, MIN_HEIGHT) && box.top - GAP - EDGE > below + shift;
  // Smooth or instant according to the page's `scroll-behavior` (instant for reduced motion).
  if (!up && shift > 0) (dialog ?? window).scrollBy({ top: shift });
  return up;
}

/**
 * Select-only combobox following the WAI-ARIA pattern: focus stays on the trigger and
 * `aria-activedescendant` tracks the highlighted option. The list is a popover, so it sits
 * in the top layer where no dialog or scroll container can clip or cover it.
 */
export function Select({ label, value, options, onChange, className = "", labelClassName, triggerClassName = "", textClassName = "", chevronClassName = "right-3" }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const opensUp = useRef(false);
  const selected = Math.max(0, options.findIndex((o) => o.value === value));
  const optionId = (index: number) => `${id}-option-${index}`;

  const show = (index = selected) => {
    setActive(index);
    setOpen(true);
  };

  const choose = (index: number) => {
    setOpen(false);
    if (options[index].value !== value) onChange(options[index].value);
  };

  /** Matches the panel to the trigger's width, directly below it when there is room. */
  const place = useCallback(() => {
    const list = panel.current;
    const box = trigger.current?.getBoundingClientRect();
    if (!list || !box) return;

    const up = opensUp.current;
    const room = up ? box.top - GAP - EDGE : window.innerHeight - box.bottom - GAP - EDGE;

    Object.assign(list.style, {
      left: `${box.left}px`,
      width: `${box.width}px`,
      top: up ? "auto" : `${box.bottom + GAP}px`,
      bottom: up ? `${window.innerHeight - box.top + GAP}px` : "auto",
      maxHeight: `${Math.max(0, Math.min(MAX_HEIGHT, room))}px`,
    });
  }, []);

  useLayoutEffect(() => {
    const list = panel.current;
    if (!open || !list) return;

    list.showPopover();
    list.style.maxHeight = `${MAX_HEIGHT}px`;
    opensUp.current = makeRoom(trigger.current!, Math.min(list.scrollHeight + 2, MAX_HEIGHT));
    place();

    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!list.contains(target) && !trigger.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);

    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      if (list.isConnected) list.hidePopover();
    };
  }, [open, place]);

  useEffect(() => {
    if (open) document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  const typeahead = (character: string) => {
    const now = Date.now();
    const text = (now - typed.current.at > 600 ? "" : typed.current.text) + character.toLowerCase();
    typed.current = { text, at: now };
    const from = open ? active : selected;
    // A single letter moves on to the next match; a longer string refines the current one.
    const order = options.map((_, i) => (from + i + (text.length === 1 ? 1 : 0)) % options.length);
    const match = order.find((i) => options[i].label.toLowerCase().startsWith(text));
    if (match !== undefined) show(match);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    const printable = key.length === 1 && key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey;
    const last = options.length - 1;

    if (printable) return typeahead(key);

    if (!open) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(key)) show();
      else if (key === "Home") show(0);
      else if (key === "End") show(last);
      else return;
    } else if (key === "ArrowDown") setActive(Math.min(active + 1, last));
    else if (key === "ArrowUp") setActive(Math.max(active - 1, 0));
    else if (key === "Home") setActive(0);
    else if (key === "End") setActive(last);
    else if (key === "Enter" || key === " ") choose(active);
    else if (key === "Escape") {
      event.stopPropagation(); // close only the list, not a surrounding dialog
      setOpen(false);
    } else {
      if (key === "Tab") setOpen(false);
      return;
    }
    event.preventDefault();
  };

  const groups = [...new Set(options.map((o) => o.group))];

  return (
    <div className={className}>
      <label id={`${id}-label`} htmlFor={id} className={labelClassName}>{label}</label>
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? optionId(active) : undefined}
        aria-labelledby={`${id}-label`}
        onClick={(e) => {
          e.currentTarget.focus(); // Safari does not focus buttons on click
          if (open) setOpen(false);
          else show();
        }}
        onKeyDown={onKeyDown}
        // Firefox activates a button on Space keyup, which would reopen the list.
        onKeyUp={(e) => e.key === " " && e.preventDefault()}
        onBlur={() => setOpen(false)}
        className={`block w-full truncate text-left ${triggerClassName} ${textClassName}`}
      >
        {options[selected].label}
      </button>
      <ChevronDown
        aria-hidden
        size={18}
        className={`pointer-events-none absolute bottom-3.5 text-forest transition-transform duration-200 ${open ? "rotate-180" : ""} ${chevronClassName}`}
      />
      <div
        ref={panel}
        id={`${id}-list`}
        role="listbox"
        aria-labelledby={`${id}-label`}
        popover="manual"
        // Keeps focus on the trigger while the pointer is used inside the list.
        onPointerDown={(e) => e.preventDefault()}
        onMouseDown={(e) => e.preventDefault()}
        className="dropdown-panel inset-auto m-0 overflow-y-auto overscroll-contain rounded-xs border border-line bg-ivory p-1 text-charcoal normal-case tracking-normal shadow-xl shadow-charcoal/15 text-shadow-none"
      >
        {open &&
          groups.map((group, g) => (
            <div key={group ?? ""} role={group ? "group" : "presentation"} aria-labelledby={group ? `${id}-group-${g}` : undefined}>
              {group && <div id={`${id}-group-${g}`} role="presentation" className="eyebrow border-t border-line px-3 pt-3 pb-1 text-stone">{group}</div>}
              {options.map((option, i) =>
                option.group !== group ? null : (
                  <div
                    key={option.value}
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === selected}
                    data-active={i === active || undefined}
                    onPointerMove={() => i !== active && setActive(i)}
                    onClick={() => choose(i)}
                    className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xs px-3 py-2 data-active:bg-sand aria-selected:text-forest ${textClassName}`}
                  >
                    <span>{option.label}</span>
                    <Check aria-hidden size={18} className={`shrink-0 text-forest ${i === selected ? "" : "invisible"}`} />
                  </div>
                ),
              )}
            </div>
          ))}
      </div>
    </div>
  );
}
