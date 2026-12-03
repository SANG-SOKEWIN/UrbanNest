import type { Metadata } from "next";
import Link from "next/link";
import { Badge, button, card, Empty, PageHeader } from "@/components/admin/ui";
import { Gallery } from "@/components/detail/Gallery";
import { requireAdmin } from "@/lib/admin/auth";
import { loadProperty } from "@/lib/admin/property-record";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Preview" };

export default async function Page({ params }: PageProps<"/admin/properties/[id]/preview">) {
  const { row, images, amenities } = await loadProperty(await requireAdmin(), (await params).id);

  return (
    <>
      <PageHeader title={row.title} description={`Preview · ${row.district}, ${row.location} · ${formatPrice(row.price ?? 0, row.purpose)}`}>
        <Badge value={row.publication_status} />
        <Link href={`/admin/properties/${row.id}`} className={button}>Back to editing</Link>
        {row.publication_status === "published" && <Link href={`/properties/${row.slug}`} className={button}>Open public page</Link>}
      </PageHeader>
      <div className={`${card} max-w-4xl p-4 sm:p-5`}>
        {images.length > 0 ? <Gallery title={row.title} images={images.map((i) => ({ src: i.path, alt: i.alt }))} /> : <Empty>No photographs yet.</Empty>}
        <p className="mt-4 font-semibold">{row.bedrooms} bed · {row.bathrooms} bath · {row.area_sqm} m² · {row.type}</p>
        {row.description.map((text) => <p key={text} className="mt-3 max-w-2xl leading-6 text-muted">{text}</p>)}
        <p className="mt-6"><strong>Amenities:</strong> {amenities.join(", ") || "None"}</p>
        <p className="mt-2"><strong>Features:</strong> {row.features.join(", ") || "None"}</p>
      </div>
    </>
  );
}
