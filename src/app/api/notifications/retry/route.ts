import { createHash, timingSafeEqual } from "node:crypto";
import { retryNotifications } from "@/lib/enquiries/notifications";
import { privateDatabase } from "@/lib/enquiries/server";
import { telegramConfig } from "@/lib/enquiries/telegram";

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Retries unsent Telegram notifications. Requires `Authorization: Bearer <NOTIFICATION_RETRY_SECRET>`.
 * Without a configured secret of at least 32 characters, the route does not exist.
 */
export async function POST(request: Request) {
  const secret = process.env.NOTIFICATION_RETRY_SECRET ?? "";
  if (secret.length < 32) return new Response(null, { status: 404 });

  const given = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) return new Response(null, { status: 401 });

  try {
    return Response.json(await retryNotifications(privateDatabase(), telegramConfig()));
  } catch (error) {
    console.error("Retry failed:", error instanceof Error ? error.message : "unknown");
    return Response.json({ error: "Retry failed" }, { status: 500 });
  }
}
