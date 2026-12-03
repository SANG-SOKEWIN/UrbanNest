"use client";

import { CheckCircle2, Info } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { SubmitResult } from "@/lib/enquiries/service";
import { KIND_LABEL } from "@/lib/enquiries/validation";
import { formatDate } from "@/lib/format";

type Done = Extract<SubmitResult, { status: "saved" | "demo" }>;

/** Shown only after the server has answered: "saved" means the record exists. */
export function Outcome({ result }: { result: Done }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const saved = result.status === "saved";
  const Icon = saved ? CheckCircle2 : Info;

  const details: [string, string | null][] = [
    ["Reference", result.status === "saved" ? result.reference : null],
    ["Request", KIND_LABEL[result.kind]],
    ["Property", result.propertyTitle],
    ["Preferred time", result.status === "saved" && result.date ? `${formatDate(result.date)}, ${result.time} (Cambodia time)` : null],
    ["Status", saved ? "Pending confirmation" : "Not saved (demonstration)"],
  ];

  return (
    <div className="text-center">
      <Icon aria-hidden size={44} strokeWidth={1.25} className="mx-auto text-forest" />
      <h3 ref={heading} tabIndex={-1} className="mt-4 text-4xl outline-none">
        {saved ? "Thank you." : "Thank you for trying the demo."}
      </h3>
      <dl className="mt-6 border-t border-line text-left">
        {details.map(([term, value]) =>
          value ? (
            <div key={term} className="flex flex-wrap justify-between gap-x-4 border-b border-line py-3">
              <dt className="eyebrow text-stone">{term}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
      <p className="mt-5 text-left leading-7 text-stone">
        {saved
          ? `Your request is recorded and awaits confirmation from an agent.${result.kind === "viewing" ? " It is not a confirmed appointment." : ""} In a real service an agent would contact you to agree the next step; as this is a portfolio demonstration, nobody will.`
          : "Your details were checked, then discarded. Nothing was saved or sent, and nobody will contact you. Saving is limited to authorised testing."}
      </p>
      <Link
        href="/properties"
        onClick={(e) => e.currentTarget.closest("dialog")?.close()}
        className="eyebrow mt-7 flex min-h-13 items-center justify-center bg-forest px-7 text-ivory hover:bg-forest-deep"
      >
        Return to properties
      </Link>
    </div>
  );
}
