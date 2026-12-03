"use client";

import { useState } from "react";
import { Select, type SelectOption } from "@/components/ui/Select";

interface Props {
  name: string;
  label: string;
  options: SelectOption[];
  defaultValue?: string;
  /** Pass both to control the value from outside. */
  value?: string;
  onChange?: (value: string) => void;
  hideLabel?: boolean;
  className?: string;
}

/** The site's dropdown, submitting its value with an ordinary form. */
export function FormSelect({ name, label, options, defaultValue = "", value, onChange, hideLabel, className = "" }: Props) {
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? (options.some((o) => o.value === own) ? own : (options[0]?.value ?? ""));

  return (
    <div className={`min-w-0 ${className}`}>
      <input type="hidden" name={name} value={current} />
      <Select
        label={label}
        value={current}
        options={options}
        onChange={(next) => (onChange ?? setOwn)(next)}
        className="relative"
        labelClassName={hideLabel ? "sr-only" : "mb-1 block text-xs font-bold tracking-wide text-stone uppercase"}
        triggerClassName="min-h-11 border border-line bg-white pr-9 pl-3 hover:border-forest"
        textClassName="text-sm font-normal tracking-normal normal-case"
      />
    </div>
  );
}
