import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { popularLocations } from "@/data/locations";
import { getLocationCounts } from "@/lib/properties/repository";
import { propertiesHref } from "@/lib/search";

export async function PopularLocations() {
  await connection();
  // Without counts the tiles still work as links, so they simply omit the number.
  const counts = await getLocationCounts().catch((error: unknown) => {
    console.error(error);
    return null;
  });

  return (
    <section id="locations" aria-labelledby="locations-title" className="bg-sand py-24 md:py-32">
      <div className="container-page">
        <SectionHeading
          id="locations-title"
          eyebrow="Popular locations"
          title="Four places, four rhythms"
          description="Select a destination to see the homes listed there."
        />
        <div className="mt-14 grid gap-5 md:grid-cols-12">
          {popularLocations.map((place, i) => {
            const count = counts?.[place.name];
            const wide = i === 0 || i === 3;
            return (
              <Link
                key={place.name}
                href={propertiesHref({ location: place.name })}
                className={`group relative h-96 overflow-hidden text-left text-white md:h-[26rem] ${wide ? "md:col-span-7" : "md:col-span-5"}`}
              >
                <Image
                  src={place.image}
                  alt={place.imageAlt}
                  fill
                  sizes="(min-width: 768px) 60vw, 150vw"
                  className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-105"
                />
                {/* The shade belongs to the caption, so it covers only as much photo as the text needs. */}
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-linear-to-t from-black/85 via-black/65 via-[calc(100%_-_6rem)] to-transparent p-6 pt-24 text-shadow-md md:p-8 md:pt-24">
                  <span>
                    <span className="eyebrow block">{count === undefined ? "View homes" : count === 0 ? "Coming soon" : `${count} ${count === 1 ? "home" : "homes"}`}</span>
                    <span className="mt-1 block font-serif text-[2.5rem] leading-tight underline-offset-8 group-hover:underline group-hover:decoration-1">{place.name}</span>
                    <span className="mt-2 block text-base leading-6">{place.note}</span>
                  </span>
                  <span className="flex size-12 shrink-0 items-center justify-center border border-white/70 transition-colors group-hover:bg-ivory group-hover:text-forest-deep group-focus-visible:bg-ivory group-focus-visible:text-forest-deep">
                    <ArrowRight aria-hidden className="text-shadow-none" />
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
