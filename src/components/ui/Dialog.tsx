"use client";

import { X } from "lucide-react";
import { useId, type ReactNode, type Ref } from "react";

interface Props {
  ref: Ref<HTMLDialogElement>;
  title: string;
  children: ReactNode;
  /** "sheet" rises from the bottom on small screens. */
  variant?: "centered" | "sheet" | "wide";
}

/** Native modal dialog: focus is trapped, Escape closes and the page behind is inert. */
export function Dialog({ ref, title, children, variant = "centered" }: Props) {
  const id = useId();
  const position = {
    centered: "m-auto w-[calc(100%-2rem)] max-w-xl max-h-[90dvh]",
    sheet: "mt-auto mb-0 w-full max-w-none max-h-[92dvh] sm:my-auto sm:max-w-xl",
    wide: "m-auto w-[calc(100%-1rem)] max-w-5xl max-h-[94dvh]",
  }[variant];

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className={`overscroll-contain bg-ivory p-0 text-left text-charcoal normal-case text-shadow-none backdrop:bg-black/60 sm:mx-auto ${position}`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-ivory py-3 pr-3 pl-6">
        <h2 id={id} className="text-3xl">{title}</h2>
        <button type="button" aria-label="Close dialog" className="flex size-12 shrink-0 items-center justify-center" onClick={(e) => e.currentTarget.closest("dialog")?.close()}>
          <X aria-hidden />
        </button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}
