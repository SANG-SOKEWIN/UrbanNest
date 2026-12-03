/**
 * Telegram setup helpers. Reads the token from .env.local and never prints it.
 *   npm run telegram:chat-id   lists chats that have messaged your bot
 *   npm run telegram:test      sends one real test message to TELEGRAM_CHAT_ID
 */
import { existsSync } from "node:fs";
import { sendTelegramMessage, telegramConfig } from "@/lib/enquiries/telegram";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const config = telegramConfig();

async function main(command: string) {
  if (!config.token) throw new Error("Set TELEGRAM_BOT_TOKEN in .env.local first.");

  if (command === "chat-id") {
    const response = await fetch(`${config.apiBase}/bot${config.token}/getUpdates`).catch(() => {
      throw new Error("Could not reach Telegram.");
    });
    const body = (await response.json()) as { ok: boolean; description?: string; result?: { message?: { chat: { id: number; type: string; first_name?: string; title?: string } } }[] };
    if (!body.ok) throw new Error(`Telegram refused the request: ${body.description}`);
    const chats = new Map(body.result!.flatMap((u) => (u.message ? [[u.message.chat.id, u.message.chat] as const] : [])));
    if (chats.size === 0) console.log("No messages yet. Send your bot any message in Telegram, then run this again.");
    for (const chat of chats.values()) console.log(`TELEGRAM_CHAT_ID=${chat.id}   (${chat.type}: ${chat.first_name ?? chat.title})`);
    return;
  }

  if (!config.chatId) throw new Error("Set TELEGRAM_CHAT_ID in .env.local first.");
  const result = await sendTelegramMessage(config, "UrbanNest test message. Your bot is connected.");
  if (!result.ok) throw new Error(`Not sent: ${result.error}`);
  console.log("Sent. Check Telegram.");
}

main(process.argv[2] ?? "").catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
