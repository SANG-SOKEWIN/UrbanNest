/**
 * What happens to a submission. Free of framework imports so it can be tested directly.
 * Never logs submitted values: only error codes.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { deliverNotification } from "@/lib/enquiries/notifications";
import type { TelegramConfig } from "@/lib/enquiries/telegram";
import { validateEnquiry, type EnquiryKind, type FieldErrors } from "@/lib/enquiries/validation";
import type { DatabaseClient } from "@/lib/supabase/client";

export const MIN_CODE_LENGTH = 12;

export type SubmitResult =
  | { status: "saved"; reference: string; kind: EnquiryKind; propertyTitle: string | null; date: string | null; time: string | null }
  | { status: "demo"; kind: EnquiryKind; propertyTitle: string | null }
  | { status: "invalid"; errors: FieldErrors }
  | { status: "unavailable" }
  | { status: "limited" }
  | { status: "error" };

export interface Dependencies {
  /** Empty or short: every submission is a demonstration and nothing is stored. */
  accessCode: string;
  /** Client holding the secret key. Created only when something is to be stored. */
  database: () => DatabaseClient;
  /** Published listing lookup with the public key. */
  findProperty: (id: string) => Promise<{ title: string; availability: string } | null>;
  telegram: TelegramConfig;
  /** Visitor identifier, used only in hashed form for rate limiting. */
  clientAddress: string;
  /** Submissions allowed per visitor in ten minutes. */
  limit?: number;
  hashSecret: string;
}

const digest = (value: string) => createHash("sha256").update(value).digest();
const sameCode = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

async function allowed(db: DatabaseClient, bucket: string, limit: number, seconds: number) {
  const result = await db.rpc("hit_rate_limit", { p_bucket: bucket, p_limit: limit, p_window_seconds: seconds });
  if (result.error) throw new Error(`rate limit check failed (${result.error.code})`);
  return result.data;
}

export async function submitEnquiry(raw: unknown, deps: Dependencies): Promise<SubmitResult> {
  const input = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;

  // Honeypot: people never see this field. Report a failure, never a false success.
  if (input.website) return { status: "error" };

  const checked = validateEnquiry(input);
  if (!checked.ok) return { status: "invalid", errors: checked.errors };
  const enquiry = checked.value;

  try {
    const property = enquiry.propertyId ? await deps.findProperty(enquiry.propertyId) : null;
    if (enquiry.propertyId && (!property || (enquiry.kind === "viewing" && property.availability === "unavailable"))) {
      return { status: "unavailable" };
    }
    const propertyTitle = property?.title ?? null;

    const code = typeof input.accessCode === "string" ? input.accessCode.trim() : "";
    if (!code) return { status: "demo", kind: enquiry.kind, propertyTitle };

    const wrongCode: SubmitResult = { status: "invalid", errors: { accessCode: "That access code isn’t right. Leave it empty to use demo mode." } };
    if (deps.accessCode.length < MIN_CODE_LENGTH) return wrongCode;

    const db = deps.database();
    const visitor = createHmac("sha256", deps.hashSecret).update(deps.clientAddress).digest("hex").slice(0, 32);
    if (!sameCode(code, deps.accessCode)) {
      return (await allowed(db, `code:${visitor}`, 5, 900)) ? wrongCode : { status: "limited" };
    }
    if (!(await allowed(db, `submit:${visitor}`, deps.limit ?? 5, 600)) || !(await allowed(db, "submit:all", (deps.limit ?? 5) * 12, 3600))) {
      return { status: "limited" };
    }

    const saved = await db.rpc("submit_enquiry", {
      p_submission_key: enquiry.submissionKey,
      p_kind: enquiry.kind,
      p_full_name: enquiry.fullName,
      p_phone: enquiry.phone,
      p_preferred_contact: enquiry.preferredContact,
      p_email: enquiry.email ?? undefined,
      p_topic: enquiry.topic ?? undefined,
      p_message: enquiry.message ?? undefined,
      p_property_id: enquiry.propertyId ?? undefined,
      p_preferred_date: enquiry.date ?? undefined,
      p_preferred_time: enquiry.time ?? undefined,
    });
    if (saved.error?.code === "UN001") return { status: "unavailable" };
    if (saved.error?.code === "UN002") return { status: "invalid", errors: { time: "Choose a later date or time." } };
    const row = saved.data?.[0];
    if (saved.error || !row) throw new Error(`submit_enquiry failed (${saved.error?.code ?? "no row"})`);

    // The enquiry is stored from here on: nothing below may turn this into a failure.
    if (!row.duplicate) {
      try {
        await deliverNotification(db, row.notification_id, deps.telegram);
      } catch (error) {
        console.error("Notification not delivered:", error instanceof Error ? error.message : "unknown");
      }
    }

    return { status: "saved", reference: row.reference, kind: enquiry.kind, propertyTitle, date: enquiry.date, time: enquiry.time };
  } catch (error) {
    console.error("Enquiry not saved:", error instanceof Error ? error.message : "unknown");
    return { status: "error" };
  }
}
