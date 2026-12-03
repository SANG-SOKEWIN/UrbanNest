"use server";

import { randomUUID } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { detectImage, MAX_IMAGE_BYTES, validateProperty, type FieldErrors } from "@/lib/admin/property-form";
import { requireEnv } from "@/lib/supabase/config";

const BUCKET = "property-images";
const publicPrefix = () => `${requireEnv("SUPABASE_URL")}/storage/v1/object/public/${BUCKET}/`;
/** Images must be ones shipped with the site or uploaded to this project's bucket. */
const allowedImage = (path: string) => /^\/images\/[\w/.-]+$/.test(path) || path.startsWith(publicPrefix());

export interface FormState {
  errors: FieldErrors;
  message: string;
}

export async function saveProperty(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const checked = validateProperty(Object.fromEntries(form), allowedImage);
  if (!checked.ok) return { errors: checked.errors, message: "Please correct the highlighted fields." };

  const { data, error } = await admin.db.rpc("save_property", { p: JSON.parse(JSON.stringify(checked.value)) });
  if (error?.code === "23505") return { errors: { slug: "Another listing already uses this web address." }, message: "Not saved." };
  if (error?.code === "UN005") return { errors: { images: "A published listing needs at least one photograph." }, message: "Not saved." };
  if (error) {
    console.error("save_property failed:", error.code);
    return { errors: {}, message: "The listing could not be saved. Nothing was changed." };
  }

  updateTag("properties"); // public pages show the change on their next request
  redirect(`/admin/properties/${data}?saved=1`);
}

export async function setPublication(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const status = (["draft", "published", "archived"] as const).find((s) => s === form.get("status"));
  if (!status) return;

  const { error } = await admin.db.rpc("set_publication", { p_id: id, p_status: status });
  if (error?.code === "UN005") redirect(`/admin/properties/${id}?needsphoto=1`);
  if (error) throw new Error(`set_publication failed (${error.code})`);
  updateTag("properties");
  redirect(`/admin/properties/${id}?status=${status}`);
}

export async function uploadImage(form: FormData): Promise<{ path: string } | { error: string }> {
  const admin = await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image file." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "Images must be 4 MB or smaller." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = detectImage(bytes);
  if (!kind) return { error: "Only JPEG, PNG and WebP images are accepted." };

  // The server chooses the file name; the uploaded name is never used.
  const name = `${randomUUID()}.${kind.extension}`;
  const { error } = await admin.db.storage.from(BUCKET).upload(name, bytes, { contentType: kind.mime, cacheControl: "31536000" });
  if (error) {
    console.error("upload failed:", error.message);
    return { error: "The image could not be uploaded." };
  }
  return { path: publicPrefix() + name };
}
