"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ComponentProps, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { formatPrice } from "@/lib/format";
import { budgetOptions, defaultQuery, propertiesHref, type SearchQuery } from "@/lib/search";
import { LOCATIONS, PROPERTY_TYPES, type ListingStatus } from "@/types/property";

const tabs = [
  { value: "all", label: "All homes" },
  { value: "sale", label: "Buy" },
  { value: "rent", label: "Rent" },
] as const;

const budgetGroups: { status: ListingStatus; label: string }[] = [
  { status: "sale", label: "To buy" },
  { status: "rent", label: "To rent, per month" },
];

/** The control fills the whole box, so every part of the field is clickable. */
function Field(props: Pick<ComponentProps<typeof Select>, "label" | "value" | "options" | "onChange">) {
  return (
    <Select
      {...props}
      className="relative border border-line bg-white/70 transition-colors hover:border-forest"
      labelClassName="eyebrow pointer-events-none absolute top-3 left-4 text-forest"
      triggerClassName="h-19 pt-6 pr-10 pl-4"
      textClassName="font-serif text-[1.35rem] font-semibold"
      chevronClassName="right-3"
    />
  );
}

export function SearchPanel() {
  const router = useRouter();
  const [draft, setDraft] = useState(defaultQuery);
  const update = (patch: Partial<SearchQuery>) => setDraft({ ...draft, ...patch });

  // A budget value is "sale:500000" or "rent:1500", so choosing one also selects buy or rent.
  const budgetValue = draft.maxPrice === null ? "" : `${draft.status}:${draft.maxPrice}`;
  const setBudget = (value: string) => {
    const [status, price] = value.split(":");
    update(value ? { status: status as ListingStatus, maxPrice: Number(price) } : { maxPrice: null });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    router.push(propertiesHref(draft));
  };

  return (
    <form role="search" aria-label="Property search" onSubmit={submit} className="border-t-4 border-forest bg-ivory text-charcoal shadow-2xl shadow-black/20">
      <fieldset className="flex border-b border-line">
        <legend className="sr-only">Buy or rent</legend>
        {tabs.map((tab) => (
          <label
            key={tab.value}
            className="eyebrow flex min-h-14 flex-1 cursor-pointer items-center justify-center px-3 transition-colors hover:bg-sand has-checked:bg-forest has-checked:text-ivory has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-current sm:flex-none sm:px-10"
          >
            <input
              type="radio"
              name="status"
              className="sr-only"
              checked={draft.status === tab.value}
              onChange={() => update({ status: tab.value, maxPrice: null })}
            />
            {tab.label}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto] lg:p-5">
        <Field
          label="Location"
          value={draft.location}
          onChange={(v) => update({ location: v as SearchQuery["location"] })}
          options={[{ value: "", label: "Anywhere" }, ...LOCATIONS.map((v) => ({ value: v, label: v }))]}
        />
        <Field
          label="Property type"
          value={draft.type}
          onChange={(v) => update({ type: v as SearchQuery["type"] })}
          options={[{ value: "", label: "Any type" }, ...PROPERTY_TYPES.map((v) => ({ value: v, label: v }))]}
        />
        <Field
          label="Maximum budget"
          value={budgetValue}
          onChange={setBudget}
          options={[
            { value: "", label: "No maximum" },
            ...budgetGroups
              .filter((group) => draft.status === "all" || draft.status === group.status)
              .flatMap((group) =>
                budgetOptions[group.status].map((v) => ({
                  value: `${group.status}:${v}`,
                  label: formatPrice(v, group.status),
                  group: group.label,
                })),
              ),
          ]}
        />
        <Button type="submit" className="min-h-16 sm:col-span-3 lg:col-span-1 lg:min-h-19 lg:px-10">
          <Search aria-hidden size={18} /> Search homes
        </Button>
      </div>
    </form>
  );
}
