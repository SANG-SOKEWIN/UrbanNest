/** Gemini is always mocked here; no request leaves the machine. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { aiConfig } from "@/lib/concierge/config";
import { interpret, readUnderstanding, RESPONSE_SCHEMA } from "@/lib/concierge/gemini";
import { parseMessage } from "@/lib/concierge/parse";
import { fillGaps, mergeCriteria } from "@/lib/concierge/understanding";
import { looksPersonal, regionAllowed } from "@/lib/concierge/guard";
import type { Catalogue } from "@/lib/concierge/recommend";
import { respond, type Dependencies } from "@/lib/concierge/service";
import { emptyCriteria } from "@/lib/concierge/types";

const env = { GEMINI_API_KEY: "test-key-SECRET", CONCIERGE_AI_MODE: "public", CONCIERGE_DAILY_BUDGET: "100" };
const config = aiConfig(env);
const question = { message: "villa please", history: [], criteria: emptyCriteria };
const ok = (data: object | string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: typeof data === "string" ? data : JSON.stringify(data) }] } }] }));
const status = (code: number) => new Response(JSON.stringify({ error: { message: "echo of the visitor's words" } }), { status: code });
const search = { lang: "en", intent: "search", status: "sale", location: "Phnom Penh", type: "Villa" };
const permit = async () => true;
const mock = (...replies: (Response | Error)[]) => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  for (const reply of replies) fetch.mockImplementationOnce(async () => { if (reply instanceof Error) throw reply; return reply; });
  vi.stubGlobal("fetch", fetch);
  vi.spyOn(console, "error").mockImplementation(() => {});
  return fetch;
};
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("configuration", () => {
  it("is off by default, without a key, and with no daily budget", () => {
    expect(aiConfig({}).mode).toBe("off");
    expect(aiConfig({ CONCIERGE_AI_MODE: "public" }).mode).toBe("off");
    expect(aiConfig({ GEMINI_API_KEY: "k" }).mode).toBe("off");
    expect(aiConfig({ GEMINI_API_KEY: "k", CONCIERGE_AI_MODE: "public" }).limits.publicDaily).toBe(0);
  });
  it("has configurable models and only a local address override", () => {
    expect(config.models).toEqual(["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]);
    expect(aiConfig({ GEMINI_MODEL: "gemini-3.6-flash", GEMINI_FALLBACK_MODEL: "" }).models).toEqual(["gemini-3.6-flash"]);
    expect(aiConfig({ GEMINI_MODEL: "../../evil" }).models).not.toContain("../../evil");
    expect(aiConfig({ GEMINI_API_BASE_URL: "https://evil.example" }).apiBase).toBe("https://generativelanguage.googleapis.com");
  });
});

describe("requests to Gemini", () => {
  it("sends the key only in a header and reads structured output", async () => {
    const fetch = mock(ok(search));
    expect(await interpret(config, question, permit)).toMatchObject({ ok: true, understanding: { intent: "search", criteria: { type: "Villa", status: "sale" } } });
    const [address, options] = fetch.mock.calls[0];
    expect(String(address)).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
    expect(options!.headers).toMatchObject({ "x-goog-api-key": "test-key-SECRET" });
    expect(String(options!.body)).not.toContain("SECRET");
  });
  it.each([429, 503, 504])("falls back to the second model once after %i", async (code) => {
    const fetch = mock(status(code), ok(search));
    expect((await interpret(config, question, permit)).ok).toBe(true);
    expect(String(fetch.mock.calls[1][0])).toContain("gemini-3.1-flash-lite");
  });
  it("gives up after two attempts, for timeouts and malformed answers too", async () => {
    const timeout = Object.assign(new Error("slow"), { name: "TimeoutError" });
    const fetch = mock(timeout, ok("not json"));
    expect(await interpret(config, question, permit)).toEqual({ ok: false, reason: "error" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("does not retry a rejected request, and never logs the response body", async () => {
    const fetch = mock(status(403));
    const log = vi.spyOn(console, "error");
    expect((await interpret(config, question, permit)).ok).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(log.mock.calls.flat().join(" ")).not.toMatch(/echo|SECRET|villa please/);
  });
  it("sends nothing without budget, and counts the retry", async () => {
    const fetch = mock(status(503));
    expect(await interpret(config, question, async () => false)).toEqual({ ok: false, reason: "limit" });
    expect(fetch).not.toHaveBeenCalled();
    let budget = 1;
    await interpret(config, question, async () => budget-- > 0);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("model output is untrusted", () => {
  it("rejects unusable shapes", () => {
    for (const raw of ["", "[]", "null", '{"intent":"delete_everything"}', "<script>"]) expect(readUnderstanding(raw), raw).toBeNull();
  });
  it("drops anything outside the allowed values", () => {
    const result = readUnderstanding(JSON.stringify({ intent: "search", location: "Atlantis", maxPrice: -5, reply: "Free villa! Call me", amenities: ["pool", "x"], district: "<img>" }));
    expect(result).toMatchObject({ criteria: { amenities: ["pool"] } });
    expect(JSON.stringify(result)).not.toContain("Free villa");
  });
});

describe("what may be sent", () => {
  it.each(["mail me at a@b.com", "call 012 345 678", "+855 12 345 678", "លេខ ០១២ ៣៤៥ ៦៧៨"])("treats %s as personal", (m) => expect(looksPersonal(m)).toBe(true));
  it.each(["villa under $300,000", "between 500 and 1000", "budget 250000", "3 bedrooms 2027-01"])("allows %s", (m) => expect(looksPersonal(m)).toBe(false));
  it("refuses the regions Google's free terms exclude", () => {
    for (const code of ["DE", "FR", "GB", "CH", "NO"]) expect(regionAllowed(code, true), code).toBe(false);
    for (const code of ["KH", "US", "SG"]) expect(regionAllowed(code, true)).toBe(true);
    expect(regionAllowed(null, true)).toBe(false);
    expect(regionAllowed(null, false)).toBe(true);
  });
});

describe("a conversation turn", () => {
  const catalogue: Catalogue = { search: async () => ({ items: [], total: 0 }), details: async () => new Map() };
  const deps = (patch: Partial<Dependencies> = {}): Dependencies => ({ catalogue, config, regionAllowed: true, consume: async () => true, ...patch });
  const input = { message: "buy a villa", criteria: emptyCriteria, lang: null, history: ["my email is a@b.com", "I like Kampot"], consent: true, testerCode: "" };

  it.each([
    ["consent", { consent: false }, {}],
    ["personal", { message: "call me on 012 345 678" }, {}],
    ["region", {}, { regionAllowed: false }],
    ["off", {}, { config: aiConfig({}) }],
    ["off", {}, { config: aiConfig({ ...env, CONCIERGE_AI_MODE: "tester", CONCIERGE_TESTER_CODE: "tester-code-123456" }) }],
  ] as const)("does not contact Gemini: %s", async (reason, patch, extra) => {
    const fetch = mock();
    const turn = await respond({ ...input, ...patch }, deps(extra));
    expect(turn.ai).toEqual({ mode: "basic", reason });
    expect(fetch).not.toHaveBeenCalled();
    expect(turn.blocks.length).toBeGreaterThan(0);
  });
  it("uses Gemini after consent, with personal details removed from history", async () => {
    const fetch = mock(ok({ lang: "km", intent: "search", status: "sale" }));
    const turn = await respond({ ...input, message: "ចង់ទិញវីឡា" }, deps());
    expect(turn).toMatchObject({ ai: { mode: "on" }, lang: "km" });
    expect(String(fetch.mock.calls[0][1]!.body)).not.toContain("a@b.com");
  });
  it("keeps working when Gemini fails or the budget cannot be checked", async () => {
    mock(status(503), status(503));
    expect((await respond(input, deps())).ai).toEqual({ mode: "basic", reason: "error" });
    const turn = await respond(input, deps({ consume: async () => { throw new Error("db"); } }));
    expect(turn.ai).toEqual({ mode: "basic", reason: "limit" });
    expect(turn.criteria).toMatchObject({ status: "sale", type: "Villa" });
  });
  it("uses the tester pool only with the right code", async () => {
    const pools: string[] = [];
    mock(ok(search), ok(search));
    const tester = aiConfig({ ...env, CONCIERGE_TESTER_CODE: "tester-code-123456" });
    const consume = async (pool: string) => { pools.push(pool); return true; };
    await respond({ ...input, testerCode: "tester-code-123456" }, deps({ config: tester, consume }));
    await respond({ ...input, testerCode: "wrong-code-123456789" }, deps({ config: tester, consume }));
    expect(pools).toEqual(["tester", "public"]);
  });
});

describe("criteria the model leaves out", () => {
  const model = (criteria: object, extra: object = {}) => ({ lang: "en" as const, intent: "search" as const, criteria, clear: [], compare: [], faq: null, ...extra });

  it("requires an answer for every field", () => {
    expect(RESPONSE_SCHEMA.required).toEqual(Object.keys(RESPONSE_SCHEMA.properties));
  });

  // The live answer to this message on 2026-12-04 had no place and no budget.
  it("takes a plainly stated place and budget from the keyword parser", () => {
    const parsed = parseMessage("We're a family looking to buy a villa in Phnom Penh, and we can spend up to 700k");
    expect(fillGaps(model({ status: "sale", type: "Villa" }), parsed).criteria).toMatchObject({ location: "Phnom Penh", maxPrice: 700_000 });
    expect(fillGaps(model({}), parseMessage("ខ្ញុំចង់ជួលអាផាតមិននៅសៀមរាប")).criteria).toMatchObject({ location: "Siem Reap", status: "rent" });
  });

  it("never overrides the model or restores what it cleared", () => {
    const parsed = parseMessage("villa in Kampot under 300k");
    const filled = fillGaps(model({ location: "Siem Reap" }, { clear: ["maxPrice"] }), parsed);
    expect(filled.criteria.location).toBe("Siem Reap");
    expect(filled.criteria.maxPrice).toBeUndefined();
  });
});

describe('"any location"', () => {
  const district = { ...emptyCriteria, status: "rent" as const, location: "Phnom Penh" as const, district: "Tuol Kork", type: "Apartment" as const };

  it("drops the district along with the city, even if the model misses the request", () => {
    expect(mergeCriteria(district, {}, ["location"])).toMatchObject({ location: null, district: null, status: "rent", type: "Apartment" });
    const model = { lang: "en" as const, intent: "search" as const, criteria: {}, clear: [], compare: [], faq: null };
    const filled = fillGaps(model, parseMessage("Any location"));
    expect(mergeCriteria(district, filled.criteria, filled.clear)).toMatchObject({ location: null, district: null });
  });
});

describe("district short names", () => {
  it("reads them in any case and in Khmer", () => {
    for (const message of ["tk", "house in TK", "toul kork", "ទួលគោក"]) expect(parseMessage(message).criteria.district, message).toBe("Tuol Kork");
    expect(parseMessage("ttp apartment").criteria.district).toBe("Toul Tompoung");
    expect(parseMessage("thanks for the tks").criteria.district).toBeUndefined();
  });

  it("searches the district even when the model does not recognise it", () => {
    const model = { lang: "en" as const, intent: "offtopic" as const, criteria: {}, clear: [], compare: [], faq: null };
    expect(fillGaps(model, parseMessage("tk"))).toMatchObject({ intent: "search", criteria: { district: "Tuol Kork" } });
  });
});
