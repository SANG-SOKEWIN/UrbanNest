import type { Metadata } from "next";
import Link from "next/link";
import { PropertyForm } from "@/components/admin/PropertyForm";
import { Badge, button, PageHeader, primary } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { setPublication } from "@/lib/admin/property-actions";
import { loadProperty } from "@/lib/admin/property-record";

export const metadata: Metadata = { title: "Edit property" };

export default async function Page({ params, searchParams }: PageProps<"/admin/properties/[id]">) {
  const admin = await requireAdmin();
  const { row, images, amenities } = await loadProperty(admin, (await params).id);
  const { saved, needsphoto } = await searchParams;
  const status = row.publication_status;

  const change = (to: "draft" | "published" | "archived", label: string, style = button) => (
    <form action={setPublication}>
      <input type="hidden" name="id" value={row.id} />
      <input type="hidden" name="status" value={to} />
      <button type="submit" className={style}>{label}</button>
    </form>
  );

  return (
    <>
      <PageHeader title={row.title} description={`${row.id} · /properties/${row.slug}`}>
        <Badge value={status} />
        <Link href={`/admin/properties/${row.id}/preview`} className={button}>Preview</Link>
        {status !== "published" && change("published", "Publish", primary)}
        {status === "published" && change("draft", "Unpublish")}
        {status !== "archived" ? change("archived", "Archive") : change("draft", "Restore as draft")}
      </PageHeader>
      <p role="status" className="mb-3 rounded-lg bg-info-soft px-3 py-2 font-medium text-info empty:hidden">
        {saved ? "Saved." : needsphoto ? "Add and save a photograph before publishing." : ""}
      </p>
      <PropertyForm
        key={row.updated_at}
        initial={{
          id: row.id, title: row.title, slug: row.slug, district: row.district, location: row.location, type: row.type, purpose: row.purpose,
          price: String(row.price), bedrooms: String(row.bedrooms), bathrooms: String(row.bathrooms), area: String(row.area_sqm),
          availability: row.availability, featured: row.is_featured, description: row.description.join("\n\n"),
          features: row.features.join("\n"), amenities: amenities.join("\n"), images,
        }}
      />
    </>
  );
}
