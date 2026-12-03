"use server";

import { emptyCriteria, type AskInput, type Turn } from "@/lib/concierge/types";

export async function askConcierge(input: AskInput): Promise<Turn> {
  return { blocks: [{ kind: "text", text: input.lang === "km" ? "សូមរង់ចាំ។" : "Search is being set up." }], criteria: emptyCriteria, lang: input.lang ?? "en", ai: { mode: "basic", reason: "off" } };
}
