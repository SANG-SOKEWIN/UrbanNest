/**
 * Loads the demonstration listings. Safe to run repeatedly: rows are matched on their
 * natural keys, so a second run changes nothing. Running it again restores the seeded
 * listings to the values in scripts/data/properties.ts; other rows are left alone.
 */
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { properties } from "@scripts/data/properties";
import { unsplashCredits } from "@/data/credits";
import { createDatabaseClient, type DatabaseClient } from "@/lib/supabase/client";
import { requireEnv } from "@/lib/supabase/config";

const creditByPath = new Map(unsplashCredits.map((c) => [`/images/${c.file}`, c.source]));

function ensure<T>(result: { data: T; error: { message: string } | null }, step: string) {
  if (result.error) throw new Error(`Seeding ${step} failed: ${result.error.message}`);
  return result.data;
}

export async function seed(db: DatabaseClient) {
  ensure(
    await db.from("properties").upsert(
      properties.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        district: p.district,
        location: p.location,
        type: p.type,
        purpose: p.status,
        sale_price: p.status === "sale" ? p.price : null,
        monthly_rent: p.status === "rent" ? p.price : null,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        area_sqm: p.area,
        description: p.description,
        features: p.features,
        is_featured: p.featured,
        availability: p.availability === "under-offer" ? ("under_offer" as const) : p.availability,
        publication_status: "published" as const,
        listed_on: p.listedAt,
      })),
      { onConflict: "id" },
    ),
    "properties",
  );

  const images = properties.flatMap((p) =>
    [p.cover, ...p.gallery].map((image, position) => {
      const source = creditByPath.get(image.src);
      if (!source) throw new Error(`No image credit recorded for ${image.src}`);
      return { property_id: p.id, position, path: image.src, alt: image.alt, credit_source: source, credit_license: "Unsplash License" };
    }),
  );
  ensure(await db.from("property_images").upsert(images, { onConflict: "property_id,position" }), "images");

  const names = [...new Set(properties.flatMap((p) => p.amenities))];
  ensure(await db.from("amenities").upsert(names.map((name) => ({ name })), { onConflict: "name", ignoreDuplicates: true }), "amenities");
  const amenities = ensure(await db.from("amenities").select("id, name").in("name", names), "amenities") ?? [];
  const amenityId = new Map(amenities.map((a) => [a.name, a.id]));

  const links = properties.flatMap((p) =>
    p.amenities.map((name, position) => ({ property_id: p.id, amenity_id: amenityId.get(name)!, position })),
  );
  ensure(await db.from("property_amenities").upsert(links, { onConflict: "property_id,amenity_id" }), "amenity links");

  // Remove images and links that the source data no longer has for these listings.
  for (const p of properties) {
    ensure(await db.from("property_images").delete().eq("property_id", p.id).gt("position", p.gallery.length), "old images");
    const keep = p.amenities.map((name) => amenityId.get(name)!);
    ensure(await db.from("property_amenities").delete().eq("property_id", p.id).not("amenity_id", "in", `(${keep.join(",")})`), "old links");
  }

  return { properties: properties.length, images: images.length, amenities: names.length, amenityLinks: links.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const url = requireEnv("SUPABASE_URL");
  console.log(`Seeding ${new URL(url).host} …`);
  seed(createDatabaseClient(url, requireEnv("SUPABASE_SECRET_KEY")))
    .then((summary) => console.log("Done:", summary))
    .catch((error: Error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
