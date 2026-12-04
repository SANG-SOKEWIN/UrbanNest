/**
 * One chat turn. Free of framework imports. Gemini is used only when every condition
 * holds; otherwise keyword understanding answers, so the concierge always works.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import type { AiConfig } from "@/lib/concierge/config";
import { interpret } from "@/lib/concierge/gemini";
import { looksPersonal } from "@/lib/concierge/guard";
import { detectLang, parseMessage } from "@/lib/concierge/parse";
import { answer, type Catalogue } from "@/lib/concierge/recommend";
import { MAX_HISTORY, MAX_MESSAGE, type AiState, type AskInput, type Turn } from "@/lib/concierge/types";
import { cleanCriteria, fillGaps, type Understanding } from "@/lib/concierge/understanding";

export interface Dependencies {
  catalogue: Catalogue;
  config: AiConfig;
  regionAllowed: boolean;
  /** Reserves one request from the budget. Must be durable and atomic. */
  consume: (pool: "public" | "tester") => Promise<boolean>;
}

const digest = (value: string) => createHash("sha256").update(value).digest();
const matches = (a: string, b: string) => b !== "" && timingSafeEqual(digest(a), digest(b));

export async function respond(raw: unknown, deps: Dependencies): Promise<Turn> {
  const input = (typeof raw === "object" && raw !== null ? raw : {}) as Partial<AskInput>;
  const clean = (value: unknown) => (typeof value === "string" ? value.replace(/[^\P{Cc}\n]/gu, "").trim().slice(0, MAX_MESSAGE) : "");
  const message = clean(input.message);
  const previous = cleanCriteria(input.criteria);
  const history = (Array.isArray(input.history) ? input.history : []).slice(-MAX_HISTORY).map(clean).filter((h) => h && !looksPersonal(h));
  const chosen = input.lang === "en" || input.lang === "km" ? input.lang : null;

  const { config } = deps;
  const tester = matches(clean(input.testerCode), config.testerCode);
  const blocked: AiState | null =
    config.mode === "off" || (config.mode === "tester" && !tester) ? { mode: "basic", reason: "off" }
    : !deps.regionAllowed ? { mode: "basic", reason: "region" }
    : input.consent !== true ? { mode: "basic", reason: "consent" }
    : looksPersonal(message) ? { mode: "basic", reason: "personal" }
    : null;

  let ai: AiState = blocked ?? { mode: "on" };
  let understanding: Understanding = parseMessage(message);
  if (!blocked && message) {
    // A failure to check the budget counts as no budget.
    const permit = () => deps.consume(tester ? "tester" : "public").catch(() => false);
    const result = await interpret(config, { message, history, criteria: previous }, permit);
    if (result.ok) understanding = fillGaps(result.understanding, understanding);
    else ai = { mode: "basic", reason: result.reason };
  }

  const lang = chosen ?? (message ? detectLang(message) : "en");
  const reply = await answer(previous, understanding, lang, deps.catalogue);
  return { ...reply, lang, ai };
}
