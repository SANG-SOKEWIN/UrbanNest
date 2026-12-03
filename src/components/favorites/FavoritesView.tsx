"use client";

import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useFavorites } from "@/components/favorites/useFavorites";
import { PropertyCard } from "@/components/property/PropertyCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { LoadError } from "@/components/ui/LoadError";
import { loadSavedHomes } from "@/lib/properties/actions";
import type { PropertySummary } from "@/types/property";

interface Loaded {
  /** Every id the server has answered for, found or not. */
  asked: Set<string>;
  homes: PropertySummary[];
}

export function FavoritesView() {
  const { ids, ready, remove } = useFavorites();
  const [loaded, setLoaded] = useState<Loaded>({ asked: new Set(), homes: [] });
  const [failed, setFailed] = useState(false);
  // Removing a home needs no request; only ids not yet looked up do.
  const unknown = ids.some((id) => !loaded.asked.has(id));

  useEffect(() => {
    if (!unknown || failed) return;
    let current = true;
    loadSavedHomes(ids)
      .then((result) => {
        if (!current) return;
        if (result.ok) setLoaded({ asked: new Set(ids), homes: result.homes });
        else setFailed(true);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [ids, unknown, failed]);

  if (failed) {
    return <LoadError title="We can’t load your saved homes right now." onRetry={() => setFailed(false)} />;
  }
  if (!ready || unknown) return <p role="status" className="py-20 text-center text-stone">Loading your saved homes…</p>;

  const saved = ids.flatMap((id) => loaded.homes.find((p) => p.id === id) ?? []);
  const missing = ids.filter((id) => !loaded.homes.some((p) => p.id === id));

  return (
    <>
      {missing.length > 0 && (
        <div role="alert" className="mb-10 flex flex-col items-start justify-between gap-4 border border-forest p-5 sm:flex-row sm:items-center">
          <p>
            {missing.length === 1 ? "One saved home is" : `${missing.length} saved homes are`} no longer listed.
          </p>
          <Button type="button" variant="outline" className="text-forest" onClick={() => remove(missing)}>
            Remove from saved
          </Button>
        </div>
      )}
      {saved.length > 0 ? (
        <>
          <p role="status" className="mb-8 font-serif text-2xl font-semibold">{saved.length} saved {saved.length === 1 ? "home" : "homes"}</p>
          <div className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((p) => <PropertyCard key={p.id} property={p} as="h2" />)}
          </div>
        </>
      ) : (
        <div className="border-y border-line py-20 text-center">
          <Heart aria-hidden size={36} strokeWidth={1.25} className="mx-auto text-forest" />
          <h2 className="mt-5 text-3xl">No saved homes yet.</h2>
          <p className="mx-auto mt-3 max-w-sm text-stone">Tap the heart on any home to keep it here for later.</p>
          <ButtonLink href="/properties" className="mt-8">Browse homes</ButtonLink>
        </div>
      )}
    </>
  );
}
