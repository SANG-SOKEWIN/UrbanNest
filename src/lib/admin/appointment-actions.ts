"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { deliverNotification, MAX_ATTEMPTS } from "@/lib/enquiries/notifications";
import { privateDatabase } from "@/lib/enquiries/server";
import { telegramConfig } from "@/lib/enquiries/telegram";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Database refusals, translated for the page. */
const PROBLEMS: Record<string, string> = { "23P01": "conflict", "23514": "slot", UN002: "time", UN003: "state" };

export async function updateViewing(form: FormData) {
  const { db } = await requireAdmin();
  const id = String(form.get("viewingId") ?? "");
  const intent = String(form.get("intent") ?? "");
  if (!UUID.test(id)) return;

  const date = String(form.get("date") ?? "");
  const time = String(form.get("time") ?? "");
  const agent = String(form.get("agentId") ?? "");
  const agent_id = UUID.test(agent) ? agent : null;
  const notes = String(form.get("notes") ?? "").replace(/[^\P{Cc}\n]/gu, "").trim().slice(0, 4000) || null;

  let change;
  if (intent === "confirm") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) redirect("/admin/appointments?view=list&problem=time");
    change = { status: "confirmed" as const, scheduled_date: date, scheduled_time: time, agent_id, notes };
  } else if (intent === "cancel") change = { status: "cancelled" as const, notes };
  else if (intent === "complete") change = { status: "completed" as const, notes };
  else if (intent === "details") change = { agent_id, notes };
  else return;

  const { error } = await db.from("viewing_requests").update(change).eq("id", id);
  if (error && !PROBLEMS[error.code]) throw new Error(`appointment update failed (${error.code})`);
  revalidatePath("/admin", "layout");
  redirect(`/admin/appointments?view=list&${error ? `problem=${PROBLEMS[error.code]}` : "saved=1"}`);
}

/**
 * Retries one alert with the Phase 4 service, which claims it atomically and enforces the
 * attempt limit. The secret key is needed only for that, after the administrator check.
 */
export async function retryNotification(form: FormData) {
  await requireAdmin();
  const id = String(form.get("notificationId") ?? "");
  if (!UUID.test(id)) return;
  const outcome = await deliverNotification(privateDatabase(), id, telegramConfig());
  revalidatePath("/admin", "layout");
  redirect(`/admin/notifications?result=${outcome}&limit=${MAX_ATTEMPTS}`);
}
