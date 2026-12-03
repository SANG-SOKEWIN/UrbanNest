"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { control, ErrorText, TextField } from "@/components/enquiry/fields";
import { Outcome } from "@/components/enquiry/Outcome";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { sendEnquiry } from "@/lib/enquiries/actions";
import type { SubmitResult } from "@/lib/enquiries/service";
import {
  addDays, CONTACT_METHODS, LIMITS, MAX_DAYS_AHEAD, nowInPhnomPenh, TIME_SLOTS, TOPICS, validateEnquiry,
  type EnquiryKind, type FieldErrors,
} from "@/lib/enquiries/validation";

interface Props {
  kind: EnquiryKind;
  property?: { id: string; title: string };
  initialMessage?: string;
}

const FAILURES = {
  unavailable: "This home is no longer available for this request. Please choose another.",
  limited: "Too many attempts. Please wait a few minutes and try again.",
  error: "We couldn’t save your request. Nothing was sent. Please try again.",
};

const empty = { fullName: "", phone: "", email: "", preferredContact: "phone", topic: "", message: "", date: "", time: "", consent: false, accessCode: "", website: "" };

export function EnquiryForm({ kind, property, initialMessage }: Props) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(() => ({ ...empty, message: initialMessage?.slice(0, LIMITS.message) ?? "" }));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState("");
  const [result, setResult] = useState<Extract<SubmitResult, { status: "saved" | "demo" }> | null>(null);
  const [sending, setSending] = useState(false);
  // One key per filled-in form: retries and double clicks cannot create a second record.
  const key = useRef("");
  const busy = useRef(false);

  if (result) return <Outcome result={result} />;

  const set = (name: keyof typeof empty, value: string | boolean) => setValues((v) => ({ ...v, [name]: value }));
  const text = (name: Exclude<keyof typeof empty, "consent">) => ({
    id: `${id}-${name}`,
    name,
    value: values[name],
    error: errors[name as keyof FieldErrors],
    onChange: (e: { target: { value: string } }) => set(name, e.target.value),
  });

  const showErrors = (next: FieldErrors) => {
    setErrors(next);
    // Move to the first problem once the messages are on screen.
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid] button, [data-invalid] input")?.focus());
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    key.current ||= crypto.randomUUID();
    const input = { ...values, kind, propertyId: property?.id ?? "", submissionKey: key.current };

    setFailure("");
    const checked = validateEnquiry(input);
    if (!checked.ok) return showErrors(checked.errors);

    busy.current = true;
    setSending(true);
    setErrors({});
    try {
      const response = await sendEnquiry(input);
      if (response.status === "saved" || response.status === "demo") setResult(response);
      else if (response.status === "invalid") showErrors(response.errors);
      else setFailure(FAILURES[response.status]);
    } catch {
      setFailure(FAILURES.error);
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  const today = nowInPhnomPenh().date;

  return (
    <form ref={form} noValidate onSubmit={submit} className="space-y-5">
      <p className="flex gap-3 border border-forest bg-sand p-4 text-sm leading-6">
        <Info aria-hidden size={20} className="mt-0.5 shrink-0 text-forest" />
        <span><strong>Portfolio demonstration.</strong> Please use made-up details. Without a tester access code, nothing is saved or sent.</span>
      </p>
      {property && <p className="font-serif text-2xl">{property.title}</p>}

      {kind !== "viewing" && (
        <div data-invalid={errors.topic ? true : undefined}>
          <Select
            label="Enquiry type"
            value={values.topic}
            onChange={(v) => set("topic", v)}
            options={[{ value: "", label: "Choose one" }, ...TOPICS[kind].map((t) => ({ value: t, label: t }))]}
            className="relative"
            labelClassName="eyebrow block text-forest"
            triggerClassName="mt-1.5 h-12 border border-line bg-white pr-10 pl-4 hover:border-forest"
          />
          <ErrorText id={`${id}-topic-error`}>{errors.topic}</ErrorText>
        </div>
      )}

      <TextField label="Full name" autoComplete="name" maxLength={LIMITS.name} required {...text("fullName")} />
      <TextField label="Phone number" type="tel" autoComplete="tel" maxLength={LIMITS.phone} required hint="For example 012 345 678, or +65 8123 4567." {...text("phone")} />
      <TextField label="Email (optional)" type="email" autoComplete="email" maxLength={LIMITS.email} {...text("email")} />

      <fieldset data-invalid={errors.preferredContact ? true : undefined}>
        <legend className="eyebrow text-forest">Preferred contact method</legend>
        <div className="mt-1.5 grid grid-cols-3 gap-2">
          {CONTACT_METHODS.map((method) => (
            <label key={method.value} className="flex min-h-12 cursor-pointer items-center justify-center border border-line bg-white px-2 text-center text-sm hover:border-forest has-checked:border-forest has-checked:bg-forest has-checked:text-ivory has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest">
              <input type="radio" name={`${id}-contact`} className="sr-only" checked={values.preferredContact === method.value} onChange={() => set("preferredContact", method.value)} />
              {method.label}
            </label>
          ))}
        </div>
        <ErrorText id={`${id}-contact-error`}>{errors.preferredContact}</ErrorText>
      </fieldset>

      {kind === "viewing" && (
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Preferred date" type="date" min={today} max={addDays(today, MAX_DAYS_AHEAD)} required {...text("date")} />
          <div data-invalid={errors.time ? true : undefined}>
            <Select
              label="Preferred time"
              value={values.time}
              onChange={(v) => set("time", v)}
              options={[{ value: "", label: "Choose a time" }, ...TIME_SLOTS.map((t) => ({ value: t, label: t }))]}
              className="relative"
              labelClassName="eyebrow block text-forest"
              triggerClassName="mt-1.5 h-12 border border-line bg-white pr-10 pl-4 hover:border-forest"
            />
            <ErrorText id={`${id}-time-error`}>{errors.time}</ErrorText>
          </div>
          <p className="-mt-3 text-sm text-stone sm:col-span-2">Cambodia time (Asia/Phnom_Penh). An agent must confirm before a viewing is arranged.</p>
        </div>
      )}

      <TextField label={kind === "viewing" ? "Notes (optional)" : "Message (optional)"} multiline rows={3} maxLength={LIMITS.message} {...text("message")} />

      {/* Honeypot for automated spam. Hidden from people and assistive technology. */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>Website<input tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set("website", e.target.value)} /></label>
      </div>

      <details className="border-y border-line" open={errors.accessCode ? true : undefined}>
        <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold text-forest">I am an authorised tester</summary>
        <div className="pb-4">
          <label htmlFor={`${id}-code`} className="eyebrow block text-forest">Tester access code</label>
          <input id={`${id}-code`} type="password" autoComplete="off" className={control} aria-invalid={Boolean(errors.accessCode)} aria-describedby={errors.accessCode ? `${id}-code-error` : undefined} value={values.accessCode} onChange={(e) => set("accessCode", e.target.value)} />
          <ErrorText id={`${id}-code-error`}>{errors.accessCode}</ErrorText>
        </div>
      </details>

      <div>
        <label className="flex cursor-pointer gap-3 text-sm leading-6">
          <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-forest" checked={values.consent} aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? `${id}-consent-error` : undefined} onChange={(e) => set("consent", e.target.checked)} />
          <span>I consent to UrbanNest processing these details to respond to this request. Saved test records are deleted after 30 days.</span>
        </label>
        <Link href="/privacy" target="_blank" className="inline-flex min-h-11 items-center pl-9 text-sm font-semibold text-forest underline underline-offset-4">Privacy notice (opens in a new tab)</Link>
        <ErrorText id={`${id}-consent-error`}>{errors.consent}</ErrorText>
      </div>

      <div role="alert">{failure && <p className="border border-red-800 p-4 text-sm font-medium text-red-800">{failure}</p>}</div>
      <ErrorText id={`${id}-form-error`}>{errors.message && !values.message ? errors.message : undefined}</ErrorText>

      <Button type="submit" className="w-full disabled:cursor-wait disabled:opacity-60" disabled={sending}>
        {sending ? "Sending…" : kind === "viewing" ? "Request viewing" : "Send enquiry"}
      </Button>
    </form>
  );
}
