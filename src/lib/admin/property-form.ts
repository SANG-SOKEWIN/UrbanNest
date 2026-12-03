/** Validation for the listing editor. Pure; used by the Server Action and tests. */
import { LOCATIONS, PROPERTY_TYPES } from "@/types/property";

export interface PropertyImageInput {
  path: string;
  alt: string;
  creditSource?: string | null;
  creditLicense?: string | null;
}

export type FieldErrors = Record<string, string>;

const lines = (value: string, separator: RegExp) => value.split(separator).map((v) => v.trim()).filter(Boolean);

export const slugify = (value: string) =>
  value.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

export function validateProperty(input: Record<string, unknown>, allowedImage: (path: string) => boolean) {
  const errors: FieldErrors = {};
  const text = (key: string) => (typeof input[key] === "string" ? (input[key] as string).replace(/[^\P{Cc}\n]/gu, "").trim() : "");
  const required = (key: string, label: string, max: number) => {
    const value = text(key);
    if (!value) errors[key] = `Enter ${label}.`;
    else if (value.length > max) errors[key] = `Use at most ${max} characters.`;
    return value;
  };
  const whole = (key: string, label: string, min: number, max: number) => {
    const value = Number(text(key));
    if (text(key) === "" || !Number.isInteger(value) || value < min || value > max) errors[key] = `${label} must be a whole number from ${min} to ${max}.`;
    return value;
  };
  const oneOf = <T extends string>(key: string, options: readonly T[]) => {
    const value = options.find((o) => o === input[key]);
    if (!value) errors[key] = "Choose an option.";
    return value!;
  };

  const title = required("title", "a name", 160);
  const slug = text("slug") || slugify(title);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) errors.slug = "Use lowercase letters, numbers and hyphens.";

  const list = (key: string, max: number) => {
    const values = [...new Set(lines(text(key), /\n/))];
    if (values.length > 30 || values.some((v) => v.length > max)) errors[key] = `Up to 30 lines of ${max} characters each.`;
    return values;
  };
  const description = lines(text("description"), /\n\s*\n/);
  if (description.length === 0) errors.description = "Enter a description.";
  else if (text("description").length > 6000) errors.description = "Use at most 6000 characters.";

  let images: PropertyImageInput[] = [];
  try {
    images = JSON.parse(text("images") || "[]");
    if (!Array.isArray(images) || images.length > 20 || images.some((i) => typeof i?.path !== "string" || !allowedImage(i.path))) {
      errors.images = "One of the images is not allowed.";
      images = [];
    } else if (images.some((i) => !String(i.alt ?? "").trim() || String(i.alt).length > 300)) {
      errors.images = "Give every image a short description.";
    }
  } catch {
    errors.images = "The image list could not be read.";
  }

  const value = {
    id: text("id") || null,
    title,
    slug,
    district: required("district", "a district", 120),
    location: oneOf("location", LOCATIONS),
    type: oneOf("type", PROPERTY_TYPES),
    purpose: oneOf("purpose", ["sale", "rent"] as const),
    price: whole("price", "Price", 1, 1_000_000_000),
    bedrooms: whole("bedrooms", "Bedrooms", 0, 50),
    bathrooms: whole("bathrooms", "Bathrooms", 0, 50),
    area: whole("area", "Floor area", 1, 100_000),
    availability: oneOf("availability", ["available", "under_offer", "unavailable"] as const),
    featured: input.featured === "on",
    description,
    features: list("features", 120),
    amenities: list("amenities", 80),
    images,
  };

  return Object.keys(errors).length > 0 ? { ok: false as const, errors } : { ok: true as const, value };
}

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** Identifies an image by its content, not by its name or the type the browser claims. */
export function detectImage(bytes: Uint8Array) {
  const starts = (signature: number[], at = 0) => signature.every((byte, i) => bytes[at + i] === byte);
  if (starts([0xff, 0xd8, 0xff])) return { mime: "image/jpeg", extension: "jpg" };
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", extension: "png" };
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return { mime: "image/webp", extension: "webp" };
  return null;
}
