import type { Metadata } from "next";
import { FavoritesView } from "@/components/favorites/FavoritesView";
import { getAllSummaries } from "@/lib/properties/repository";

export const metadata: Metadata = { title: "Saved homes" };

export default async function FavoritesPage() {
  return (
    <div className="container-page pt-[calc(var(--spacing-header)+4rem)] pb-24 md:pb-32">
      <p className="eyebrow text-forest">Your shortlist</p>
      <h1 className="mt-4 text-5xl leading-[1.05] md:text-7xl">Saved homes</h1>
      <p className="body-copy mt-5 mb-12 max-w-xl">Your favorites are stored in this browser only. No account is needed.</p>
      <FavoritesView properties={await getAllSummaries()} />
    </div>
  );
}
