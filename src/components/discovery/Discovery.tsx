"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { Filters } from "@/components/discovery/Filters";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Select";
import { countFilters, defaultQuery, propertiesHref, SORT_OPTIONS, type SearchQuery, type SortOrder } from "@/lib/search";

interface Props {
  /** The query parsed from the URL, which is the single source of truth. */
  query: SearchQuery;
  total: number;
  children: ReactNode;
}

export function Discovery({ query, total, children }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState(query);
  // The newest requested query, so that quick successive changes build on each other.
  const [latest, setLatest] = useState(query);
  const [seen, setSeen] = useState(query);
  const drawer = useRef<HTMLDialogElement>(null);
  const active = countFilters(query);

  if (seen !== query) {
    setSeen(query);
    setLatest(query);
  }

  const apply = (patch: Partial<SearchQuery>) => {
    const next = { ...latest, page: 1, ...patch };
    setLatest(next);
    startTransition(() => router.push(propertiesHref(next), { scroll: false }));
  };

  const clear = () => apply({ ...defaultQuery, sort: latest.sort });
  const priceError = query.minPrice !== null && query.maxPrice !== null && query.minPrice > query.maxPrice;

  return (
    <div className="container-page pb-24 md:pb-32">
      <div role="search" aria-label="Filter properties" className="border-y border-line py-5">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() });
          }}
        >
          <input
            key={query.q}
            name="q"
            type="search"
            maxLength={80}
            defaultValue={query.q}
            aria-label="Search by property name or location"
            placeholder="Name, district or city"
            className="h-13 min-w-0 flex-1 border border-line bg-white/70 px-4 text-base hover:border-forest"
          />
          <Button type="submit" aria-label="Search" className="px-5 sm:px-8">
            <Search aria-hidden size={18} /><span className="hidden sm:inline">Search</span>
          </Button>
        </form>

        <div className="mt-5 hidden grid-cols-4 gap-4 lg:grid">
          <Filters value={latest} onChange={apply} />
        </div>

        <Button
          type="button"
          variant="outline"
          aria-haspopup="dialog"
          className="mt-3 w-full text-forest lg:hidden"
          onClick={() => {
            setDraft(query);
            drawer.current?.showModal();
          }}
        >
          <SlidersHorizontal aria-hidden size={18} /> Filters{active > 0 && ` (${active})`}
        </Button>
      </div>

      <Dialog ref={drawer} title="Filters" variant="sheet">
        <div className="grid gap-4 sm:grid-cols-2">
          <Filters value={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />
        </div>
        <div className="sticky bottom-0 -mx-6 mt-6 -mb-6 flex gap-3 border-t border-line bg-ivory px-6 py-4">
          <Button type="button" variant="outline" className="px-4" onClick={() => setDraft({ ...defaultQuery, q: draft.q, sort: draft.sort })}>
            Reset
          </Button>
          <Button
            type="button"
            className="flex-1"
            onClick={() => {
              drawer.current?.close();
              apply(draft);
            }}
          >
            Apply filters
          </Button>
        </div>
      </Dialog>

      <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-6">
          <p role="status" className="font-serif text-2xl font-semibold">
            {pending ? "Updating results…" : `${total} ${total === 1 ? "home" : "homes"} found`}
          </p>
          {active > 0 && (
            <button type="button" onClick={clear} className="eyebrow min-h-11 text-forest underline underline-offset-8">Clear filters</button>
          )}
        </div>
        <Select
          label="Sort by"
          value={latest.sort}
          onChange={(v) => apply({ sort: v as SortOrder })}
          options={[...SORT_OPTIONS]}
          className="relative flex items-center gap-3 sm:w-80"
          labelClassName="eyebrow shrink-0 text-forest"
          triggerClassName="h-12 min-w-0 flex-1 border border-line bg-white/70 pr-10 pl-3 transition-colors hover:border-forest"
        />
      </div>

      {priceError && <p role="alert" className="mb-6 border border-forest p-4">The minimum price is higher than the maximum price.</p>}
      {query.status === "all" && query.sort.startsWith("price") && total > 0 && (
        <p className="mb-6 text-sm text-stone">Homes for sale are listed first, then monthly rentals. Each group is ordered by price.</p>
      )}

      <div aria-busy={pending} className={`transition-opacity ${pending ? "opacity-50" : ""}`}>
        {total > 0 ? (
          children
        ) : (
          <div className="border-y border-line py-20 text-center">
            <h2 className="text-3xl">No homes match that search.</h2>
            <p className="mt-3 text-stone">Try a wider budget, another location or fewer filters.</p>
            <Button type="button" className="mt-8" onClick={clear}>View all homes</Button>
          </div>
        )}
      </div>
    </div>
  );
}
