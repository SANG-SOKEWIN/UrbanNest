import type { ComponentProps, ReactNode } from "react";

export const control =
  "mt-1.5 block min-h-12 w-full border border-line bg-white px-4 py-3 text-base font-normal tracking-normal normal-case hover:border-forest aria-[invalid=true]:border-red-800";

export function ErrorText({ id, children }: { id: string; children?: ReactNode }) {
  return children ? <p id={id} className="mt-1.5 text-sm font-medium text-red-800">{children}</p> : null;
}

interface Props {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}

/** A labelled control whose hint and error are announced with it. */
export function TextField({ id, label, error, hint, multiline, ...props }: Props & { multiline?: boolean } & ComponentProps<"input"> & ComponentProps<"textarea">) {
  const Control = multiline ? "textarea" : "input";
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={id} className="eyebrow block text-forest">{label}</label>
      <Control id={id} className={control} aria-invalid={Boolean(error)} aria-describedby={described} {...props} />
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-stone">{hint}</p>}
      <ErrorText id={`${id}-error`}>{error}</ErrorText>
    </div>
  );
}
