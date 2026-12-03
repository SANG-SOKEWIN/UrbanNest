"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { placeName } from "@/lib/concierge/reply";
import { emptyCriteria, type Criteria, type Lang } from "@/lib/concierge/types";
import { UI } from "@/lib/concierge/ui-text";
import { formatUsd } from "@/lib/format";
import { budgetOptions } from "@/lib/search";
import { LOCATIONS, PROPERTY_TYPES } from "@/types/property";

const LABELS = {
  en: { status: "Buy or rent", buy: "Buy", rent: "Rent", location: "Location", type: "Property type", budget: "Maximum budget", beds: "Bedrooms", any: "Any", search: "Show homes", atLeast: (n: number) => `${n} or more` },
  km: { status: "ទិញ ឬជួល", buy: "ទិញ", rent: "ជួល", location: "ទីតាំង", type: "ប្រភេទ", budget: "ថវិកាអតិបរមា", beds: "បន្ទប់គេង", any: "ណាក៏បាន", search: "បង្ហាញផ្ទះ", atLeast: (n: number) => `${n} ឬច្រើនជាង` },
};

/** The same search with plain choices: no typing and no AI. */
export function GuidedSearch({ lang, onSearch }: { lang: Lang; onSearch: (criteria: Criteria) => void }) {
  const [c, setC] = useState<Criteria>({ ...emptyCriteria, status: "sale" });
  const t = LABELS[lang];
  const field = (label: string, value: string, options: { value: string; label: string }[], change: (value: string) => void) => (
    <Select
      label={label}
      value={value}
      options={options}
      onChange={change}
      className="relative"
      labelClassName="block text-xs font-bold text-forest"
      triggerClassName="mt-1 h-12 border border-line bg-white pr-9 pl-3 hover:border-forest"
      textClassName="text-sm"
    />
  );
  const any = { value: "", label: t.any };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(c);
  };

  return (
    <form onSubmit={submit} aria-label={UI[lang].guided} className="mt-3 space-y-3 border border-line bg-sand/50 p-3">
      {field(t.status, c.status ?? "sale", [{ value: "sale", label: t.buy }, { value: "rent", label: t.rent }], (v) => setC({ ...c, status: v as "sale" | "rent", maxPrice: null }))}
      {field(t.location, c.location ?? "", [any, ...LOCATIONS.map((l) => ({ value: l, label: placeName(l, lang) }))], (v) => setC({ ...c, location: (v || null) as Criteria["location"] }))}
      {field(t.type, c.type ?? "", [any, ...PROPERTY_TYPES.map((p) => ({ value: p, label: p }))], (v) => setC({ ...c, type: (v || null) as Criteria["type"] }))}
      {field(t.budget, String(c.maxPrice ?? ""), [any, ...budgetOptions[c.status ?? "sale"].map((n) => ({ value: String(n), label: formatUsd(n) }))], (v) => setC({ ...c, maxPrice: v ? Number(v) : null }))}
      {field(t.beds, String(c.beds ?? ""), [any, ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: t.atLeast(n) }))], (v) => setC({ ...c, beds: v ? Number(v) : null }))}
      <Button type="submit" className="w-full">{t.search}</Button>
    </form>
  );
}
