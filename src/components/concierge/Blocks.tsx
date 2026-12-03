"use client";

import type { Block, Criteria, Lang } from "@/lib/concierge/types";

interface Props {
  blocks: Block[];
  criteria: Criteria;
  lang: Lang;
  onSend: (message: string) => void;
}

/** Renders server blocks as plain text and our own components; nothing is interpreted as HTML. */
export function Blocks({ blocks, onSend }: Props) {
  return (
    <div className="mt-3 space-y-2">
      {blocks.map((block, i) => {
        if (block.kind === "text") return <p key={i} className="max-w-[90%] border border-line bg-white p-3 text-sm leading-6 break-words whitespace-pre-line">{block.text}</p>;
        if (block.kind === "options") {
          return (
            <ul key={i} className="flex flex-wrap gap-2">
              {block.options.map((option) => (
                <li key={option.label}><button type="button" onClick={() => onSend(option.send)} className="min-h-11 border border-forest px-3 text-sm text-forest hover:bg-forest/5">{option.label}</button></li>
              ))}
            </ul>
          );
        }
        return null;
      })}
    </div>
  );
}
