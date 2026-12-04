import type { MetadataRoute } from "next";
import { site } from "@/data/site";
import { searchProperties } from "@/lib/properties/repository";
import { defaultQuery } from "@/lib/search";

// Listings change in the database, so the sitemap is built on request, not at build time.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Published listings only: Row Level Security hides drafts and archived homes.
  const { items } = await searchProperties({ ...defaultQuery, page: 10 });
  const pages = ["", "/properties", "/privacy", "/credits", ...items.map((p) => `/properties/${p.slug}`)];
  return pages.map((path) => ({ url: `${site.url}${path}` }));
}
