import type { Metadata } from "next";
import { Discovery } from "@/components/discovery/Discovery";
import { PropertyCard } from "@/components/property/PropertyCard";
import { ButtonLink } from "@/components/ui/Button";
import { searchProperties } from "@/lib/properties/repository";
import { parseQuery, propertiesHref } from "@/lib/search";

export const metadata: Metadata = {
  title: "Properties",
  // Filtered and paged views are variations of one page.
  alternates: { canonical: "/properties" },
  description: "Search fictional demonstration listings to buy or rent in Phnom Penh, Siem Reap, Kampot and Sihanoukville.",
};

export default async function PropertiesPage({ searchParams }: PageProps<"/properties">) {
  const query = parseQuery(await searchParams);
  const { items, total } = await searchProperties(query);

  return (
    <>
      <header className="container-page pt-[calc(var(--spacing-header)+4rem)] pb-10">
        <p className="eyebrow text-forest">Property discovery</p>
        <h1 className="mt-4 text-5xl leading-[1.05] md:text-7xl">
          Homes to <em className="font-normal">buy and rent</em>
        </h1>
        <p className="body-copy mt-5 max-w-2xl">
          Browse villas, apartments, townhouses and houses in four Cambodian destinations. All listings are
          fictional demonstration data.
        </p>
      </header>
      <Discovery query={query} total={total}>
        <div className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => <PropertyCard key={p.id} property={p} as="h2" eager={i === 0} />)}
        </div>
        {items.length < total && (
          <div className="mt-16 flex flex-col items-center gap-4">
            <p className="text-sm text-stone">Showing {items.length} of {total}</p>
            <ButtonLink href={propertiesHref({ ...query, page: query.page + 1 })} scroll={false} variant="outline" className="text-forest">
              Load more homes
            </ButtonLink>
          </div>
        )}
      </Discovery>
    </>
  );
}
