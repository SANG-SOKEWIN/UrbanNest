"use client";

import type { ComponentProps } from "react";
import { Select } from "@/components/ui/Select";
import { toSlug, type SearchQuery } from "@/lib/search";
import { LOCATIONS, PROPERTY_TYPES, type ListingStatus } from "@/types/property";

const box = "mt-1.5 h-12 w-full border border-line bg-white/70 text-base transition-colors hover:border-forest disabled:cursor-not-allowed disabled:opacity-50";

function FilterSelect(props: Pick<ComponentProps<typeof Select>, "label" | "value" | "options" | "onChange">) {
  return (
    <Select {...props} className="relative self-start" labelClassName="eyebrow block text-forest" triggerClassName={`${box} pr-9 pl-3`} />
  );
}

/** Includes the current value even when a hand-edited URL asks for more than the presets. */
function atLeast(current: number | null) {
  const counts = [...new Set([1, 2, 3, 4, 5, ...(current ? [current] : [])])].sort((a, b) => a - b);
  return [{ value: "", label: "Any" }, ...counts.map((n) => ({ value: String(n), label: `${n} or more` }))];
}

interface Props {
  value: SearchQuery;
  onChange: (patch: Partial<SearchQuery>) => void;
}

const count = (v: string) => (v ? Number(v) : null);

/** Every filter except the text search. Used inline on desktop and in the mobile drawer. */
export function Filters({ value, onChange }: Props) {
  const unpriced = value.status === "all";

  return (
    <>
      <FilterSelect
        label="Buy or rent"
        value={value.status}
        // Sale prices and monthly rents differ, so bounds reset when the status changes.
        onChange={(v) => onChange({ status: v as ListingStatus | "all", minPrice: null, maxPrice: null })}
        options={[{ value: "all", label: "Buy and rent" }, { value: "sale", label: "Buy" }, { value: "rent", label: "Rent" }]}
      />
      <FilterSelect
        label="Location"
        value={value.location && toSlug(value.location)}
        onChange={(v) => onChange({ location: LOCATIONS.find((l) => toSlug(l) === v) ?? "" })}
        options={[{ value: "", label: "Anywhere" }, ...LOCATIONS.map((v) => ({ value: toSlug(v), label: v }))]}
      />
      <FilterSelect
        label="Property type"
        value={value.type && toSlug(value.type)}
        onChange={(v) => onChange({ type: PROPERTY_TYPES.find((t) => toSlug(t) === v) ?? "" })}
        options={[{ value: "", label: "Any type" }, ...PROPERTY_TYPES.map((v) => ({ value: toSlug(v), label: v }))]}
      />
      <FilterSelect label="Bedrooms" value={String(value.beds ?? "")} onChange={(v) => onChange({ beds: count(v) })} options={atLeast(value.beds)} />
      <FilterSelect label="Bathrooms" value={String(value.baths ?? "")} onChange={(v) => onChange({ baths: count(v) })} options={atLeast(value.baths)} />
      {(["minPrice", "maxPrice"] as const).map((key) => (
        <label key={key} className="block">
          <span className="eyebrow block text-forest">
            {key === "minPrice" ? "Min price" : "Max price"} (USD{value.status === "rent" ? " / month" : ""})
          </span>
          <input
            // Remount when the URL changes so the box never shows a stale number.
            key={`${value.status}-${value[key]}`}
            name={key}
            type="number"
            inputMode="numeric"
            min={0}
            step="any"
            disabled={unpriced}
            placeholder={unpriced ? "Choose buy or rent" : "No limit"}
            defaultValue={value[key] ?? ""}
            onBlur={(e) => {
              const next = Number(e.target.value) > 0 ? Math.round(Number(e.target.value)) : null;
              if (next !== value[key]) onChange({ [key]: next });
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className={`${box} px-3`}
          />
        </label>
      ))}
    </>
  );
}
