"use client";

import Link from "next/link";
import { useState, useTransition, type DragEvent } from "react";
import { SelectForm, type Action } from "@/components/admin/controls";
import { Avatar } from "@/components/admin/ui";
import { LEAD_STAGES, type LeadStage } from "@/lib/admin/types";

export interface Card {
  id: string;
  reference: string;
  name: string;
  kind: string;
  property: string;
  agent: string;
  created: string;
  status: LeadStage;
}

const STAGE_COLOR: Record<LeadStage, string> = {
  new: "bg-info", contacted: "bg-primary", viewing_scheduled: "bg-[#6b4fa3]", negotiating: "bg-warning", closed: "bg-success", lost: "bg-control",
};

/** Drag a card between columns, or use its "Stage" control with a keyboard or on touch. */
export function PipelineBoard({ cards, base, setStage }: { cards: Card[]; base: string; setStage?: Action }) {
  const [over, setOver] = useState<LeadStage | null>(null);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  const drop = (stage: LeadStage) => (event: DragEvent) => {
    event.preventDefault();
    setOver(null);
    const card = cards.find((c) => c.id === event.dataTransfer.getData("text/plain"));
    if (!card || card.status === stage || !setStage) return;
    const form = new FormData();
    form.set("leadId", card.id);
    form.set("stage", stage);
    setMessage("");
    start(async () => {
      try {
        await setStage(form);
      } catch {
        setMessage("The stage could not be changed.");
      }
    });
  };

  return (
    <>
      <p role="status" className="text-muted empty:hidden">{pending ? "Saving…" : message}</p>
      <div className="flex gap-3 overflow-x-auto pb-3" role="region" aria-label="Sales pipeline board" tabIndex={0}>
        {LEAD_STAGES.map((stage) => {
          const list = cards.filter((c) => c.status === stage.value);
          return (
            <section key={stage.value} aria-label={stage.label}
              onDragOver={setStage ? (e) => { e.preventDefault(); setOver(stage.value); } : undefined}
              onDragLeave={() => setOver(null)} onDrop={drop(stage.value)}
              className={`flex w-[17rem] shrink-0 flex-col rounded-[10px] border bg-[#f0f3f1] ${over === stage.value ? "border-primary ring-2 ring-primary/20" : "border-border"}`}>
              <h2 className="flex items-center gap-2 px-3 py-2.5 text-[0.8125rem]">
                <span aria-hidden className={`size-2 rounded-full ${STAGE_COLOR[stage.value]}`} />
                {stage.label}
                <span className="ml-auto rounded-full bg-card px-2 text-xs font-medium text-muted tabular-nums">{list.length}</span>
              </h2>
              <ul className="min-h-24 space-y-2 px-2 pb-2">
                {list.length === 0 && <li className="rounded-lg border border-dashed border-control/60 px-3 py-4 text-center text-xs text-[#4c5750]">No leads</li>}
                {list.map((card) => (
                  <li key={card.id} draggable={Boolean(setStage)} onDragStart={(e) => e.dataTransfer.setData("text/plain", card.id)}
                    className={`rounded-lg border border-border bg-card p-3 shadow-[0_1px_2px_rgb(23_34_28/0.06)] transition-shadow hover:shadow-md ${setStage ? "cursor-grab active:cursor-grabbing" : ""}`}>
                    <Link className="font-semibold hover:text-primary hover:underline" href={`${base}/leads/${card.id}`} draggable={false}>{card.name}</Link>
                    <p className="mt-0.5 truncate text-[0.8125rem]">{card.property}</p>
                    <p className="mt-2 inline-block rounded-md bg-soft px-1.5 py-0.5 text-xs font-medium text-primary">{card.kind}</p>
                    <p className="mt-2 flex items-center gap-2 text-xs text-muted">
                      <Avatar name={card.agent === "Unassigned" ? "" : card.agent} small />
                      <span className="min-w-0 truncate">{card.agent}</span>
                      <span className="ml-auto shrink-0">{card.created}</span>
                    </p>
                    {setStage && (
                      <div className="mt-2 border-t border-border pt-2">
                        <SelectForm action={setStage} hidden={{ leadId: card.id }} name="stage" label={`Stage for ${card.name}`} value={card.status} options={[...LEAD_STAGES]} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
