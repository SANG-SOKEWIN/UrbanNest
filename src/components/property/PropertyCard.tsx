import { ArrowUpRight, Bath, BedDouble, Maximize } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { OpeningHint } from "@/components/property/OpeningHint";
import { availabilityLabel, formatPrice } from "@/lib/format";
import type { PropertySummary } from "@/types/property";

interface Props {
  property: PropertySummary;
  /** Heading level, to keep the outline correct on each page. */
  as?: "h2" | "h3";
  /** For the first card visible on load: fetch its photograph at once. */
  eager?: boolean;
}

export function PropertyCard({ property: p, as: Heading = "h3", eager = false }: Props) {
  return (
    <article className="group relative flex h-full flex-col has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-8 has-[a:focus-visible]:outline-forest">
      <div className="relative aspect-[4/5] overflow-hidden bg-sand">
        <Image
          src={p.cover.src}
          alt={p.cover.alt}
          fill
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          // Landscape sources in a portrait frame render about 1.9x wider than the card.
          sizes="(min-width: 1312px) 760px, (min-width: 1024px) 60vw, (min-width: 640px) 90vw, 180vw"
          className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-105"
        />
        <span className="eyebrow absolute bottom-4 left-4 flex gap-1">
          <span className="bg-ivory px-3 py-1.5">For {p.status === "sale" ? "sale" : "rent"}</span>
          {p.availability !== "available" && (
            <span className="bg-charcoal px-3 py-1.5 text-ivory">{availabilityLabel[p.availability]}</span>
          )}
        </span>
      </div>
      <FavoriteButton id={p.id} title={p.title} />
      <p className="eyebrow mt-5 text-stone">{p.district}, {p.location}</p>
      <Heading className="mt-2 text-[2rem] leading-[1.15] font-semibold">{p.title}</Heading>
      {/* mt-auto keeps prices and specifications aligned across a row. */}
      <div className="mt-auto pt-3">
        <p className="text-2xl font-bold tracking-tight text-forest">{formatPrice(p.price, p.status)}</p>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-y border-line py-4 text-[0.9375rem] font-medium text-stone">
          <li className="flex items-center gap-2"><BedDouble aria-hidden size={18} />{p.bedrooms} bed</li>
          <li className="flex items-center gap-2"><Bath aria-hidden size={18} />{p.bathrooms} bath</li>
          <li className="flex items-center gap-2"><Maximize aria-hidden size={17} />{p.area} m²</li>
        </ul>
        {/* The ::after stretches this link over the whole card. */}
        <Link href={`/properties/${p.slug}`} className="eyebrow mt-1 flex min-h-12 items-center gap-2 text-forest outline-none after:absolute after:inset-0">
          <span className="underline decoration-1 underline-offset-8 group-hover:decoration-2">View home</span>
          <span className="sr-only">: {p.title}</span>
          <ArrowUpRight aria-hidden size={18} className="transition-transform motion-safe:group-hover:translate-x-1 motion-safe:group-hover:-translate-y-1" />
          <OpeningHint />
        </Link>
      </div>
    </article>
  );
}
