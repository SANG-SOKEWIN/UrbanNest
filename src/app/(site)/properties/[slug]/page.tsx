import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Check, ChevronRight } from "lucide-react";
import { EnquiryDialog } from "@/components/detail/EnquiryDialog";
import { Gallery } from "@/components/detail/Gallery";
import { ShareButton } from "@/components/detail/ShareButton";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { PropertyCard } from "@/components/property/PropertyCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { site } from "@/data/site";
import { availabilityLabel, formatDate, formatPrice } from "@/lib/format";
import { getPropertyBySlug, getRelatedProperties } from "@/lib/properties/repository";
import { propertiesHref } from "@/lib/search";

/** Only well-formed slugs reach the database. Null means "no such listing"; failures throw. */
async function findProperty(params: PageProps<"/properties/[slug]">["params"]) {
  await connection();
  const { slug } = await params;
  return slug.length <= 120 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? getPropertyBySlug(slug) : null;
}

export async function generateMetadata({ params }: PageProps<"/properties/[slug]">): Promise<Metadata> {
  const property = await findProperty(params);
  if (!property) return { title: "Home not found" };
  const description = `Fictional demonstration listing. ${property.description[0]}`;
  return {
    title: `${property.title}, ${property.location}`,
    description,
    alternates: { canonical: `/properties/${property.slug}` },
    openGraph: { type: "website", siteName: `${site.name} (fictional demo)`, url: `/properties/${property.slug}`, images: [{ url: property.cover.src, alt: property.cover.alt }] },
  };
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h2 className="text-3xl">{title}</h2>
      <ul className="mt-5 border-t border-line">
        {items.map((item) => (
          <li key={item} className="flex gap-3 border-b border-line py-3">
            <Check aria-hidden size={18} className="mt-1 shrink-0 text-forest" /> {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function PropertyPage({ params }: PageProps<"/properties/[slug]">) {
  const property = await findProperty(params);
  if (!property) notFound();

  const related = await getRelatedProperties(property.id);
  const price = formatPrice(property.price, property.status);
  const unavailable = property.availability === "unavailable";
  const subject = { id: property.id, title: property.title };
  const statusLabel = property.status === "sale" ? "For sale" : "For rent";
  const specs = [
    ["Bedrooms", property.bedrooms],
    ["Bathrooms", property.bathrooms],
    ["Floor area", `${property.area} m²`],
    ["Property type", property.type],
    ["Reference", property.id],
    ["Listed", formatDate(property.listedAt)],
  ];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [["Home", "/"], ["Properties", "/properties"], [property.title, `/properties/${property.slug}`]].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${site.url}${path}` })),
        }}
      />
      <div className="container-page pt-[calc(var(--spacing-header)+1rem)]">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-2 text-sm text-stone">
            {[
              ["Home", "/"],
              ["Properties", "/properties"],
              [property.location, propertiesHref({ location: property.location })],
            ].map(([label, href]) => (
              <li key={label} className="flex items-center gap-2">
                <Link href={href} className="flex min-h-11 min-w-11 items-center underline-offset-4 hover:underline">{label}</Link>
                <ChevronRight aria-hidden size={14} />
              </li>
            ))}
            <li aria-current="page" className="flex min-h-11 items-center font-semibold text-charcoal">{property.title}</li>
          </ol>
        </nav>

        <header className="mt-6 mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow text-forest">{property.district}, {property.location}</p>
            <h1 className="mt-3 text-5xl leading-[1.05] md:text-7xl">{property.title}</h1>
          </div>
          <div className="shrink-0 md:text-right">
            <p className="eyebrow text-stone">{statusLabel} · {availabilityLabel[property.availability]}</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-forest md:text-4xl">{price}</p>
          </div>
        </header>

        <Gallery images={[property.cover, ...property.gallery]} title={property.title} />

        <div className="grid gap-x-20 gap-y-12 py-16 lg:grid-cols-[minmax(0,1fr)_22rem] lg:py-24">
          <dl className="grid grid-cols-2 border-t border-line sm:grid-cols-3 lg:col-start-1">
            {specs.map(([term, value]) => (
              <div key={term} className="border-b border-line py-5 pr-3">
                <dt className="eyebrow text-stone">{term}</dt>
                <dd className="mt-1 font-serif text-2xl font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <aside aria-label="Enquire about this home" className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div className="border-t-4 border-forest bg-white/70 p-6 lg:sticky lg:top-[calc(var(--spacing-header)+1.5rem)]">
              <p className="text-2xl font-bold tracking-tight text-forest">{price}</p>
              <p className="mt-1 text-stone">{availabilityLabel[property.availability]}</p>
              <div className="mt-5 grid gap-3">
                {unavailable ? (
                  <p className="text-sm leading-6">This home can no longer be viewed. An agent can suggest alternatives.</p>
                ) : (
                  <EnquiryDialog kind="viewing" property={subject} trigger="Request a viewing" className="w-full" />
                )}
                <EnquiryDialog kind="agent" property={subject} trigger="Contact an agent" variant="outline" className="w-full text-forest" />
                <div className="flex flex-wrap gap-3">
                  <FavoriteButton id={property.id} title={property.title} variant="label" />
                  <ShareButton title={property.title} />
                </div>
              </div>
              <p className="mt-5 text-sm leading-6 text-stone">Demonstration listing. This home and its price are fictional, and the photographs are illustrative.</p>
            </div>
          </aside>

          <div className="lg:col-start-1">
            <h2 className="text-4xl">About this home</h2>
            <p className="mt-6 font-serif text-[1.7rem] leading-snug">{property.description[0]}</p>
            {property.description.slice(1).map((text) => <p key={text} className="body-copy mt-5">{text}</p>)}
            <div className="mt-14 grid gap-12 sm:grid-cols-2">
              <List title="Amenities" items={property.amenities} />
              <List title="Features" items={property.features} />
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="bg-sand py-24">
          <div className="container-page">
            <SectionHeading id="related-title" eyebrow={`More homes ${statusLabel.toLowerCase()}`} title="You may also like" />
            <div className="mt-12 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => <PropertyCard key={p.id} property={p} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
