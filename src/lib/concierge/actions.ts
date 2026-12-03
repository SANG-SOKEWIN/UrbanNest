"use server";

import { catalogue } from "@/lib/concierge/catalogue";
import { detectLang, parseMessage } from "@/lib/concierge/parse";
import { answer } from "@/lib/concierge/recommend";
import { MAX_MESSAGE, type AskInput, type Turn } from "@/lib/concierge/types";
import { cleanCriteria } from "@/lib/concierge/understanding";

export async function askConcierge(input: AskInput): Promise<Turn> {
  const message = String(input?.message ?? "").slice(0, MAX_MESSAGE).trim();
  const lang = input?.lang === "km" || input?.lang === "en" ? input.lang : detectLang(message);
  const result = await answer(cleanCriteria(input?.criteria), parseMessage(message), lang, catalogue);
  return { ...result, lang, ai: { mode: "basic", reason: "off" } };
}
