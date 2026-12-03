/** One listing, in any publication state, as the signed-in administrator. */
import { notFound } from "next/navigation";
import type { Admin } from "@/lib/admin/auth";

export async function loadProperty({ db }: Admin, id: string) {
  if (!/^UN-\d{1,9}$/.test(id)) notFound();
  const { data, error } = await db
    .from("properties")
    .select("*, images:property_images(path, alt, position, credit_source, credit_license), amenities:property_amenities(position, amenity:amenities(name))")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load the listing (${error.code})`);
  if (!data) notFound();

  return {
    row: data,
    images: [...data.images].sort((a, b) => a.position - b.position)
      .map((i) => ({ path: i.path, alt: i.alt, creditSource: i.credit_source, creditLicense: i.credit_license })),
    amenities: [...data.amenities].sort((a, b) => a.position - b.position).map((a) => a.amenity.name),
  };
}
