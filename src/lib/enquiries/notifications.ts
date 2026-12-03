/**
 * Delivery bookkeeping. The database is the source of truth: an enquiry is already saved
 * before anything here runs, and a failure only marks its notification for retry.
 */
import { formatAlert, sendTelegramMessage, type TelegramConfig } from "@/lib/enquiries/telegram";
import type { DatabaseClient } from "@/lib/supabase/client";

export const MAX_ATTEMPTS = 5;

export type DeliveryOutcome = "sent" | "failed" | "skipped";

export async function deliverNotification(db: DatabaseClient, id: string, telegram: TelegramConfig): Promise<DeliveryOutcome> {
  if (!telegram.enabled) return "skipped"; // stays pending and can be retried later

  // Claiming is atomic, so two requests cannot send the same notification.
  const claim = await db.rpc("claim_notification", { p_id: id, p_max_attempts: MAX_ATTEMPTS });
  if (claim.error) throw new Error(`claim_notification failed (${claim.error.code})`);
  const row = claim.data?.[0];
  if (!row) return "skipped";

  const result = await sendTelegramMessage(telegram, formatAlert({
    reference: row.reference,
    kind: row.kind,
    propertyTitle: row.property_title,
    preferredDate: row.preferred_date,
    preferredTime: row.preferred_time,
    submittedAt: row.submitted_at,
    status: row.status,
  }));

  const update = await db
    .from("notification_logs")
    .update({ status: result.ok ? "sent" : "failed", error: result.ok ? null : result.error, claimed_at: null })
    .eq("id", id);
  if (update.error) throw new Error(`notification update failed (${update.error.code})`);

  return result.ok ? "sent" : "failed";
}

/** Retries a small batch of unsent notifications. Intended for the retry route and a later dashboard. */
export async function retryNotifications(db: DatabaseClient, telegram: TelegramConfig, limit = 10) {
  const counts = { sent: 0, failed: 0, skipped: 0 };
  if (!telegram.enabled) return counts;

  const due = await db
    .from("notification_logs")
    .select("id")
    .neq("status", "sent")
    .lt("attempt_count", MAX_ATTEMPTS)
    // Leave very recent ones to the request that created them.
    .lt("created_at", new Date(Date.now() - 30_000).toISOString())
    .order("created_at")
    .limit(limit);
  if (due.error) throw new Error(`could not list notifications (${due.error.code})`);

  for (const { id } of due.data) counts[await deliverNotification(db, id, telegram)] += 1;
  return counts;
}
