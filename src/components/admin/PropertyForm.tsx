"use client";

import Image from "next/image";
import { useActionState, useState, useTransition } from "react";
import { FormSelect } from "@/components/admin/FormSelect";
import { button, fieldLabel, input, Panel, primary } from "@/components/admin/ui";
import { saveProperty, uploadImage } from "@/lib/admin/property-actions";
import type { PropertyImageInput } from "@/lib/admin/property-form";
import { LOCATIONS, PROPERTY_TYPES } from "@/types/property";

export interface PropertyValues {
  id: string;
  title: string;
  slug: string;
  district: string;
  location: string;
  type: string;
  purpose: string;
  price: string;
  bedrooms: string;
  bathrooms: string;
  area: string;
  availability: string;
  featured: boolean;
  description: string;
  features: string;
  amenities: string;
  images: PropertyImageInput[];
}

export function PropertyForm({ initial }: { initial: PropertyValues }) {
  const [state, action, saving] = useActionState(saveProperty, { errors: {}, message: "" });
  // Controlled values survive a rejected save; React would otherwise reset the form.
  const [values, setValues] = useState(initial);
  const [uploadError, setUploadError] = useState("");
  const [uploading, startUpload] = useTransition();
  const images = values.images;
  const setImages = (next: PropertyImageInput[]) => setValues((v) => ({ ...v, images: next }));

  const field = (name: Exclude<keyof PropertyValues, "images" | "featured">, label: string, options?: { type?: string; rows?: number; select?: [string, string][]; hint?: string }) => {
    const error = state.errors[name];
    const props = {
      id: name, name, className: input, value: values[name], "aria-invalid": Boolean(error),
      "aria-describedby": error ? `${name}-error` : undefined,
      onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [name]: e.target.value })),
    };
    if (options?.select) {
      return (
        <div>
          <FormSelect name={name} label={label} value={values[name]} onChange={(next) => setValues((v) => ({ ...v, [name]: next }))}
            options={options.select.map(([value, text]) => ({ value, label: text }))} />
          {error && <p className="mt-1 text-[0.8125rem] text-danger">{error}</p>}
        </div>
      );
    }
    return (
      <div>
        <label htmlFor={name} className={fieldLabel}>{label}</label>
        {options?.rows ? (
          <textarea {...props} rows={options.rows} className={`${input} py-2`} />
        ) : (
          <input {...props} type={options?.type ?? "text"} />
        )}
        {options?.hint && <p className="mt-1 text-xs text-muted">{options.hint}</p>}
        {error && <p id={`${name}-error`} className="mt-1 text-[0.8125rem] text-danger">{error}</p>}
      </div>
    );
  };

  const upload = (file: File) =>
    startUpload(async () => {
      setUploadError("");
      if (file.size > 4 * 1024 * 1024) return setUploadError("Images must be 4 MB or smaller.");
      const body = new FormData();
      body.set("file", file);
      try {
        const result = await uploadImage(body);
        if ("error" in result) setUploadError(result.error);
        else setValues((v) => ({ ...v, images: [...v.images, { path: result.path, alt: "" }] }));
      } catch {
        setUploadError("The image could not be uploaded.");
      }
    });

  const move = (index: number, by: number) => {
    const next = [...images];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setImages(next);
  };
  const options = (list: readonly string[]): [string, string][] => list.map((v) => [v, v]);

  return (
    <form action={action} noValidate className="max-w-5xl space-y-4">
      <input type="hidden" name="id" value={values.id} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <Panel title="Details">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {field("title", "Name")}
          {field("slug", "Web address", { hint: "Leave empty to create it from the name. Changing it breaks old links." })}
          {field("district", "District")}
          {field("location", "Location", { select: options(LOCATIONS) })}
          {field("type", "Property type", { select: options(PROPERTY_TYPES) })}
          {field("purpose", "Listing", { select: [["sale", "For sale"], ["rent", "For rent"]] })}
          {field("price", values.purpose === "rent" ? "Monthly rent (USD)" : "Sale price (USD)", { type: "number" })}
          {field("bedrooms", "Bedrooms", { type: "number" })}
          {field("bathrooms", "Bathrooms", { type: "number" })}
          {field("area", "Floor area (m²)", { type: "number" })}
          {field("availability", "Availability", { select: [["available", "Available"], ["under_offer", "Under offer"], ["unavailable", "Unavailable"]] })}
          <label className="flex min-h-10 items-center gap-2.5 self-end font-medium">
            <input type="checkbox" name="featured" className="size-4 accent-primary pointer-coarse:size-5" checked={values.featured} onChange={(e) => setValues((v) => ({ ...v, featured: e.target.checked }))} />
            Featured on the home page
          </label>
        </div>
        <div className="mt-4 space-y-4">
          {field("description", "Description", { rows: 6, hint: "Leave a blank line between paragraphs." })}
          <div className="grid gap-4 md:grid-cols-2">
            {field("amenities", "Amenities", { rows: 5, hint: "One per line." })}
            {field("features", "Features", { rows: 5, hint: "One per line." })}
          </div>
        </div>
      </Panel>

      <Panel title="Photographs">
        <p className="text-muted">The first image is the cover. JPEG, PNG or WebP, up to 4 MB. Uploaded files are publicly reachable by their address.</p>
        <ul className="mt-3 space-y-3">
          {images.map((image, i) => (
            <li key={image.path} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-2">
              <Image src={image.path} alt="" width={96} height={72} className="h-16 w-20 rounded-md object-cover" />
              <label className="min-w-48 flex-1">
                <span className={fieldLabel}>Image {i + 1} description{i === 0 ? " (cover)" : ""}</span>
                <input className={input} value={image.alt} onChange={(e) => setImages(images.map((x, n) => (n === i ? { ...x, alt: e.target.value } : x)))} />
              </label>
              <div className="flex gap-2">
                <button type="button" className={button} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move image ${i + 1} earlier`}>↑</button>
                <button type="button" className={button} disabled={i === images.length - 1} onClick={() => move(i, 1)} aria-label={`Move image ${i + 1} later`}>↓</button>
                <button type="button" className={button} onClick={() => setImages(images.filter((_, n) => n !== i))} aria-label={`Remove image ${i + 1}`}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
        <label className="mt-3 block rounded-lg border border-dashed border-control p-3">
          <span className={fieldLabel}>Add an image</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" className="block min-h-9 w-full text-sm pointer-coarse:min-h-11 file:mr-3 file:rounded-md file:border-0 file:bg-soft file:px-3 file:py-1.5 file:font-medium file:text-primary" disabled={uploading}
            onChange={(e) => { const file = e.target.files?.[0]; if (file) upload(file); e.target.value = ""; }} />
        </label>
        <p role="status" className="text-muted">{uploading ? "Uploading…" : ""}</p>
        <p role="alert" className="text-danger">{uploadError || state.errors.images}</p>
      </Panel>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center justify-end gap-3 border-t border-border bg-canvas/95 px-1 py-3 backdrop-blur-sm">
        <p role="alert" className="mr-auto font-medium text-danger">{state.message}</p>
        <button type="submit" className={primary} disabled={saving || uploading}>{saving ? "Saving…" : "Save listing"}</button>
      </div>
    </form>
  );
}
