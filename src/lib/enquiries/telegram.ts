/** Telegram Bot API delivery. Server only: the token must never reach the browser. */
import { KIND_LABEL, type EnquiryKind } from "@/lib/enquiries/validation";

export interface TelegramConfig {
  enabled: boolean;
  token: string;
  chatId: string;
  apiBase: string;
}

export function telegramConfig(env: Record<string, string | undefined> = process.env): TelegramConfig {
  // A different API address is honoured only on this machine, for tests with a stand-in.
  const override = env.TELEGRAM_API_BASE_URL;
  const local = override && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(override);
  const token = env.TELEGRAM_BOT_TOKEN ?? "";
  const chatId = env.TELEGRAM_CHAT_ID ?? "";

  return {
    enabled: env.TELEGRAM_NOTIFICATIONS_ENABLED === "true" && token !== "" && chatId !== "",
    token,
    chatId,
    apiBase: local ? override : "https://api.telegram.org",
  };
}

export interface Alert {
  reference: string;
  kind: EnquiryKind;
  propertyTitle: string | null;
  preferredDate: string | null;
  preferredTime: string | null;
  submittedAt: string;
  status: string;
}

/** Deliberately excludes names, phone numbers, email addresses and messages. */
export function formatAlert(alert: Alert) {
  const submitted = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Phnom_Penh", dateStyle: "medium", timeStyle: "short" })
    .format(new Date(alert.submittedAt));
  const status = alert.status.charAt(0).toUpperCase() + alert.status.slice(1);

  return [
    `UrbanNest: ${KIND_LABEL[alert.kind]}`,
    `Reference: ${alert.reference}`,
    alert.propertyTitle && `Property: ${alert.propertyTitle}`,
    alert.preferredDate && `Preferred viewing: ${alert.preferredDate} at ${alert.preferredTime?.slice(0, 5)} (Cambodia time)`,
    `Submitted: ${submitted} (Cambodia time)`,
    `Status: ${status}`,
  ].filter(Boolean).join("\n");
}

export type SendResult = { ok: true } | { ok: false; error: string };

/** Errors are reduced to a status and Telegram's description; the request URL holds the token. */
export async function sendTelegramMessage(config: TelegramConfig, text: string, timeoutMs = 5000): Promise<SendResult> {
  try {
    const response = await fetch(`${config.apiBase}/bot${config.token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: config.chatId, text }),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    const body = (await response.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
    if (response.ok && body?.ok) return { ok: true };

    const description = String(body?.description ?? "Unexpected response").replaceAll(config.token, "[token]").slice(0, 200);
    return { ok: false, error: `HTTP ${response.status}: ${description}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error && error.name === "TimeoutError" ? "Timed out" : "Network error" };
  }
}
