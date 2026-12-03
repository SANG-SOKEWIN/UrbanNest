import { connection } from "next/server";
import { PropertyCard } from "@/components/property/PropertyCard";
import { ButtonLink } from "@/components/ui/Button";
import { LoadError } from "@/components/ui/LoadError";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getFeaturedProperties } from "@/lib/properties/repository";

export async function FeaturedProperties() {
  await connection(); // render per request; the repository handles caching
  // A database failure must not take the rest of the landing page with it.
  const featured = await getFeaturedProperties().catch((error: unknown) => {
    console.error(error);
    return null;
  });

  return (
    <section id="properties" aria-labelledby="properties-title" className="container-page py-24 md:py-32">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <SectionHeading id="properties-title" eyebrow="Featured properties" title="Homes with room to breathe" />
        <ButtonLink href="/properties" variant="outline" className="self-start text-forest md:self-auto">View all homes</ButtonLink>
      </div>
      <div className="mt-14">
        {featured ? (
          <div className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        ) : (
          <LoadError title="We can’t load our featured homes right now." retryHref="/" />
        )}
      </div>
    </section>
  );
}
