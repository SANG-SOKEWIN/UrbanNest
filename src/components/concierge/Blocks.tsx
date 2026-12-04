"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { EnquiryDialog } from "@/components/detail/EnquiryDialog";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { placeName, summarise } from "@/lib/concierge/reply";
import type { Block, Criteria, Lang, Recommendation } from "@/lib/concierge/types";
import { UI } from "@/lib/concierge/ui-text";
import { formatPrice } from "@/lib/format";

interface Props {
  blocks: Block[];
  criteria: Criteria;
  lang: Lang;
  onSend: (message: string) => void;
  /** Called when a link leads away, so a full-screen panel can step aside. */
  onNavigate: () => void;
}

/** Search preferences only, in English for the agent. Nothing personal is carried over. */
export function preferenceNote(c: Criteria) {
  const searching = c.status || c.location || c.type || c.maxPrice || c.beds;
  return searching ? `I am looking for ${summarise(c, "en")}.${c.moveIn ? ` Preferred move-in: ${c.moveIn}.` : ""}` : undefined;
}

/** Renders server blocks as plain text and our own components; nothing is interpreted as HTML. */
function Card({ item, lang, note, onNavigate }: { item: Recommendation; lang: Lang; note?: string; onNavigate: () => void }) {
  const { property: p, reasons } = item;
  const text = UI[lang];
  const property = { id: p.id, title: p.title };
  const action = "w-full px-2 text-forest";

  return (
    <li className="border border-line bg-white">
      <div className="relative aspect-[16/9] bg-sand">
        <Image src={p.cover.src} alt={p.cover.alt} fill sizes="400px" className="object-cover" />
        <span className="absolute top-2 left-2 bg-ivory px-2 py-1 text-xs font-bold">{p.status === "sale" ? (lang === "km" ? "សម្រាប់លក់" : "For sale") : lang === "km" ? "សម្រាប់ជួល" : "For rent"}</span>
        <FavoriteButton id={p.id} title={p.title} />
      </div>
      <div className="p-3 text-sm">
        <h3 className="font-sans text-[0.9375rem] font-bold" lang="en">{p.title}</h3>
        <p className="text-stone">{p.district}, {placeName(p.location, lang)}</p>
        <p className="mt-1 text-base font-bold text-forest">{formatPrice(p.price, p.status)}</p>
        <p className="text-stone">{lang === "km" ? `បន្ទប់គេង ${p.bedrooms} · បន្ទប់ទឹក ${p.bathrooms} · ${p.area} m²` : `${p.bedrooms} bed · ${p.bathrooms} bath · ${p.area} m²`}</p>
        {reasons.length > 0 && (
          <div className="mt-2 border-t border-line pt-2">
            <p className="text-xs font-bold text-forest">{text.why}</p>
            <ul className="text-xs leading-5">{reasons.map((reason) => <li key={reason}>• {reason}</li>)}</ul>
          </div>
        )}
        <Link href={`/properties/${p.slug}`} onClick={onNavigate} className="mt-2 flex min-h-11 items-center gap-2 font-bold text-forest underline underline-offset-4">
          {text.view}<span className="sr-only">: {p.title}</span><ArrowRight aria-hidden size={16} />
        </Link>
        {/* The existing forms: nothing is submitted until the visitor completes one and consents. */}
        <div className="mt-1 grid grid-cols-2 gap-2">
          <EnquiryDialog kind="viewing" property={property} initialMessage={note} trigger={text.viewing} variant="outline" className={action} />
          <EnquiryDialog kind="agent" property={property} initialMessage={note} trigger={text.agent} variant="outline" className={action} />
        </div>
      </div>
    </li>
  );
}

export function Blocks({ blocks, criteria, lang, onSend, onNavigate }: Props) {
  const note = preferenceNote(criteria);

  return (
    // Each reply keeps the language it was written in, whatever the panel shows now.
    <div lang={lang} className="mt-3 space-y-2">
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
        if (block.kind === "properties") {
          return (
            <div key={i} className="space-y-2">
              <ul className="space-y-2">{block.items.map((item) => <Card key={item.property.id} item={item} lang={lang} note={note} onNavigate={onNavigate} />)}</ul>
              <Link href={block.href} onClick={onNavigate} className="flex min-h-11 items-center justify-center border border-forest text-sm font-bold text-forest hover:bg-forest/5">{UI[lang].all} ({block.total})</Link>
            </div>
          );
        }
        if (block.kind === "compare") {
          return (
            <ul key={i} className="space-y-2">
              {block.rows.map((row) => (
                <li key={row.location} className="border border-line bg-white p-3 text-sm">
                  <h3 className="font-sans text-[0.9375rem] font-bold">{placeName(row.location, lang)}</h3>
                  <p>{lang === "km" ? `អចលនទ្រព្យ ${row.total} · លក់ ${row.forSale} · ជួល ${row.forRent}` : `${row.total} homes · ${row.forSale} for sale · ${row.forRent} to rent`}</p>
                  {row.saleRange && <p className="text-stone">{lang === "km" ? "តម្លៃលក់៖ " : "Sale: "}{row.saleRange}</p>}
                  {row.rentRange && <p className="text-stone">{lang === "km" ? "តម្លៃជួល៖ " : "Rent: "}{row.rentRange}</p>}
                  <Link href={row.href} onClick={onNavigate} className="flex min-h-11 items-center font-bold text-forest underline underline-offset-4">{UI[lang].all}<span className="sr-only">: {row.location}</span></Link>
                </li>
              ))}
            </ul>
          );
        }
        if (block.kind === "enquire") {
          return <EnquiryDialog key={i} kind="consultation" initialMessage={note} trigger={UI[lang].consultation} variant="outline" className="w-full text-forest" />;
        }
        return null;
      })}
    </div>
  );
}
