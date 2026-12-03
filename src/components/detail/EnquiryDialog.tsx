"use client";

import { Info } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

interface Props {
  kind: "viewing" | "agent" | "consultation";
  /** Name of the home being asked about, if any. */
  subject?: string;
  trigger: ReactNode;
  variant?: "primary" | "light" | "outline";
  className?: string;
}

const copy = {
  viewing: { title: "Request a viewing", message: "I would like to arrange a viewing." },
  agent: { title: "Contact an agent", message: "I would like to know more." },
  consultation: { title: "Request a consultation", message: "My budget, preferred area and timing are:" },
};

const field = "mt-1 block min-h-12 w-full border border-line bg-white px-4 py-3 text-base font-normal tracking-normal normal-case";

/**
 * Presents the form that a later phase will connect. Sending is disabled, so nothing
 * can look as though it was submitted.
 */
export function EnquiryDialog({ kind, subject, trigger, variant, className }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { title, message } = copy[kind];

  return (
    <>
      <Button type="button" variant={variant} className={className} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        {trigger}
      </Button>
      <Dialog ref={dialog} title={title} variant="sheet">
        <p className="flex gap-3 border border-forest bg-sand p-4 text-sm leading-6">
          <Info aria-hidden size={20} className="mt-0.5 shrink-0 text-forest" />
          <span><strong>Online submissions are not live yet.</strong> They will arrive in a later phase. Nothing you type here is sent or saved.</span>
        </p>
        {subject && <p className="mt-5 font-serif text-2xl">{subject}</p>}
        <form className="mt-5 space-y-4" onSubmit={(e) => e.preventDefault()}>
          <label className="eyebrow block">Full name<input className={field} name="name" autoComplete="name" /></label>
          <label className="eyebrow block">Email<input className={field} name="email" type="email" autoComplete="email" /></label>
          <label className="eyebrow block">Phone (optional)<input className={field} name="phone" type="tel" autoComplete="tel" /></label>
          {kind === "viewing" && <label className="eyebrow block">Preferred date<input className={field} name="date" type="date" /></label>}
          <label className="eyebrow block">Message<textarea className={field} name="message" rows={3} defaultValue={message} /></label>
          <Button type="submit" disabled className="w-full disabled:cursor-not-allowed disabled:opacity-55">
            Sending not yet available
          </Button>
        </form>
      </Dialog>
    </>
  );
}
