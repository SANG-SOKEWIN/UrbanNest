"use client";

import { useFormStatus } from "react-dom";
import { button, input } from "@/components/admin/ui";

export type Action = (form: FormData) => Promise<void>;

export function Submit({ children, className = button, label }: { children: React.ReactNode; className?: string; label?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending} aria-label={label}>{pending ? "Saving…" : children}</button>;
}

/** A labelled select that saves with an explicit button, so arrow keys never change data. */
export function SelectForm({ action, hidden, name, label, value, options }: {
  action: Action;
  hidden: Record<string, string>;
  name: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  return (
    <form action={action} className="flex items-end gap-2">
      {Object.entries(hidden).map(([key, v]) => <input key={key} type="hidden" name={key} value={v} />)}
      <label className="min-w-0 flex-1">
        <span className="sr-only">{label}</span>
        <select key={value} name={name} defaultValue={value} className={input}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
      <Submit label={`Save ${label.toLowerCase()}`}>Save</Submit>
    </form>
  );
}
