import type { Metadata } from "next";
import { PropertyForm } from "@/components/admin/PropertyForm";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Add property" };

const blank = {
  id: "", title: "", slug: "", district: "", location: "Phnom Penh", type: "Villa", purpose: "sale", price: "", bedrooms: "",
  bathrooms: "", area: "", availability: "available", featured: false, description: "", features: "", amenities: "", images: [],
};

export default async function Page() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Add property" description="New listings are saved as drafts. Publish when ready." />
      <PropertyForm initial={blank} />
    </>
  );
}
