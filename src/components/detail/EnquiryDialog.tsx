"use client";

import { useRef, useState, type ReactNode } from "react";
import { EnquiryForm } from "@/components/enquiry/EnquiryForm";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

interface Props {
  kind: "viewing" | "agent" | "consultation";
  /** The home being asked about, if any. */
  property?: { id: string; title: string };
  /** Search preferences to start the message with. Never personal details. */
  initialMessage?: string;
  trigger: ReactNode;
  variant?: "primary" | "light" | "outline";
  className?: string;
}

const titles = { viewing: "Request a viewing", agent: "Contact an agent", consultation: "Request a consultation" };

export function EnquiryDialog({ kind, property, initialMessage, trigger, variant, className }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // A new form is mounted after a finished one, while half-typed forms are kept.
  const [round, setRound] = useState(0);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        className={className}
        aria-haspopup="dialog"
        onClick={() => {
          // The outcome screen has no form: start again.
          if (dialog.current && !dialog.current.querySelector("form")) setRound((r) => r + 1);
          dialog.current?.showModal();
        }}
      >
        {trigger}
      </Button>
      <Dialog ref={dialog} title={titles[kind]} variant="sheet">
        <EnquiryForm key={`${round}-${initialMessage ?? ""}`} kind={kind === "agent" ? "property" : kind} property={property} initialMessage={initialMessage} />
      </Dialog>
    </>
  );
}
