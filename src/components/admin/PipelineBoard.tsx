"use client";

import Link from "next/link";
import { useState, useTransition, type DragEvent } from "react";
import { SelectForm, type Action } from "@/components/admin/controls";
import { link } from "@/components/admin/ui";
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
      <p role="status" className="text-sm text-stone">{pending ? "Saving…" : message}</p>
      <div className="flex gap-3 overflow-x-auto pb-3" role="region" aria-label="Sales pipeline board" tabIndex={0}>
        {LEAD_STAGES.map((stage) => {
          const list = cards.filter((c) => c.status === stage.value);
          return (
            <section key={stage.value} aria-label={stage.label}
              onDragOver={setStage ? (e) => { e.preventDefault(); setOver(stage.value); } : undefined}
              onDragLeave={() => setOver(null)} onDrop={drop(stage.value)}
              className={`flex w-64 shrink-0 flex-col border bg-sand/60 ${over === stage.value ? "border-forest" : "border-line"}`}>
              <h2 className="flex items-center justify-between border-b border-line px-3 py-2 font-sans text-sm font-bold">
                {stage.label}<span className="bg-forest px-2 text-ivory tabular-nums">{list.length}</span>
              </h2>
              <ul className="min-h-24 space-y-2 p-2">
                {list.map((card) => (
                  <li key={card.id} draggable={Boolean(setStage)} onDragStart={(e) => e.dataTransfer.setData("text/plain", card.id)}
                    className={`border border-line bg-white p-3 text-sm ${setStage ? "cursor-grab" : ""}`}>
                    <Link className={link} href={`${base}/leads/${card.id}`} draggable={false}>{card.name}</Link>
                    <p className="text-stone">{card.kind}</p>
                    <p>{card.property}</p>
                    <p className="text-xs text-stone">{card.agent} · {card.created}</p>
                    {setStage && (
                      <div className="mt-2">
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
