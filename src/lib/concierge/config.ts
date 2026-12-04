/** Server configuration. AI is off unless switched on deliberately. */
export type AiMode = "off" | "tester" | "public";

export interface AiConfig {
  mode: AiMode;
  key: string;
  models: string[];
  apiBase: string;
  timeoutMs: number;
  testerCode: string;
  limits: { visitorDaily: number; publicDaily: number; testerDaily: number; perMinute: number };
}

const MODEL = /^[a-z0-9][a-z0-9.-]{2,60}$/;
const count = (value: string | undefined, fallback: number) => {
  const n = Number(value);
  return value !== undefined && value !== "" && Number.isInteger(n) && n >= 0 ? Math.min(n, 100_000) : fallback;
};

export function aiConfig(env: Record<string, string | undefined> = process.env): AiConfig {
  const primary = env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const fallback = env.GEMINI_FALLBACK_MODEL === undefined ? "gemini-3.1-flash-lite" : env.GEMINI_FALLBACK_MODEL.trim();
  const override = env.GEMINI_API_BASE_URL;
  const local = override && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(override);
  const wanted: AiMode = env.CONCIERGE_AI_MODE === "public" ? "public" : env.CONCIERGE_AI_MODE === "tester" ? "tester" : "off";
  const testerCode = env.CONCIERGE_TESTER_CODE ?? "";

  return {
    mode: env.GEMINI_API_KEY ? wanted : "off",
    key: env.GEMINI_API_KEY ?? "",
    models: [primary, fallback].filter((m) => MODEL.test(m)),
    apiBase: local ? override : "https://generativelanguage.googleapis.com",
    timeoutMs: 9000,
    testerCode: testerCode.length >= 12 ? testerCode : "",
    // No default daily budget: the owner sets it after reading their real free-tier limit.
    limits: {
      visitorDaily: count(env.CONCIERGE_VISITOR_DAILY_LIMIT, 10),
      publicDaily: count(env.CONCIERGE_DAILY_BUDGET, 0),
      testerDaily: count(env.CONCIERGE_TESTER_DAILY_BUDGET, 0),
      perMinute: count(env.CONCIERGE_PER_MINUTE_LIMIT, 8),
    },
  };
}
