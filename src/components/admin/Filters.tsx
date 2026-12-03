import { Search } from "lucide-react";
import Link from "next/link";
import { FormSelect } from "@/components/admin/FormSelect";
import { button, card, fieldLabel, ghost, input } from "@/components/admin/ui";

/** A GET form: filters live in the URL, so results can be shared and exported. */
export function FilterBar({ action, clear, children }: { action: string; clear: string; children: React.ReactNode }) {
  return (
    <form action={action} className={`${card} mb-3 flex flex-wrap items-end gap-3 p-3`}>
      {children}
      <div className="ml-auto flex gap-1">
        <Link href={clear} className={ghost}>Clear</Link>
        <button type="submit" className={button}>Apply</button>
      </div>
    </form>
  );
}

export function SearchFilter({ value, placeholder }: { value?: string; placeholder: string }) {
  return (
    <label className="relative min-w-0 flex-[2_1_13rem]">
      <span className={fieldLabel}>Search</span>
      <Search aria-hidden size={16} className="pointer-events-none absolute bottom-3 left-3 text-muted pointer-coarse:bottom-3.5" />
      <input type="search" name="q" defaultValue={value} placeholder={placeholder} className={`${input} pl-9`} />
    </label>
  );
}

export function Filter({ name, label, value, options, all = "All" }: { name: string; label: string; value?: string; options: [string, string][]; all?: string }) {
  return (
    <FormSelect key={value ?? ""} name={name} label={label} defaultValue={value} className="max-w-56 flex-[1_1_8rem] max-sm:max-w-none"
      options={[{ value: "", label: all }, ...options.map(([v, text]) => ({ value: v, label: text }))]} />
  );
}

export const DateFilter = ({ name, label, value }: { name: string; label: string; value?: string }) => (
  <label className="max-w-56 flex-[1_1_8rem] max-sm:max-w-none">
    <span className={fieldLabel}>{label}</span>
    <input type="date" name={name} defaultValue={value} className={input} />
  </label>
);
