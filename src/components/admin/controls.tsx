"use client";

import { useFormStatus } from "react-dom";
import { FormSelect } from "@/components/admin/FormSelect";
import { button } from "@/components/admin/ui";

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
    <form action={action} className="flex items-center gap-2">
      {Object.entries(hidden).map(([key, v]) => <input key={key} type="hidden" name={key} value={v} />)}
      <FormSelect key={value} name={name} label={label} defaultValue={value} options={options} hideLabel className="flex-1" />
      <Submit label={`Save ${label.toLowerCase()}`}>Save</Submit>
    </form>
  );
}
