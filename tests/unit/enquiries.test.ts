/** Validation and Telegram handling. No database; Telegram responses are mocked. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatAlert, sendTelegramMessage, telegramConfig } from "@/lib/enquiries/telegram";
import { normalizePhone, nowInPhnomPenh, validateEnquiry } from "@/lib/enquiries/validation";

// 2026-12-10 03:00 UTC is 10:00 in Phnom Penh.
const now = new Date("2026-12-10T03:00:00Z");
const base = {
  submissionKey: "0b4c8f3e-1111-4222-8333-444455556666", kind: "viewing", propertyId: "UN-1042",
  fullName: "  Sok   Dara ", phone: "012 345 678", email: "", preferredContact: "phone", message: "",
  date: "2026-12-12", time: "14:00", consent: true,
};
const errors = (patch: object) => {
  const result = validateEnquiry({ ...base, ...patch }, now);
  return result.ok ? {} : result.errors;
};

describe("phone numbers", () => {
  it.each([
    ["012 345 678", "+85512345678"],
    ["(096) 123-4567", "+855961234567"],
    ["+855 12 345 678", "+85512345678"],
    ["+65 8123 4567", "+6581234567"],
    ["+1 (415) 555-2671", "+14155552671"],
  ])("accepts %s", (input, expected) => expect(normalizePhone(input)).toBe(expected));
  it.each(["", "12345", "12 345 678", "+855 012 345 678", "012-abc-678", "+0123456789", "+1234567890123456"])("rejects %s", (input) =>
    expect(normalizePhone(input)).toBeNull(),
  );
});

describe("validation", () => {
  it("normalises a valid viewing request", () => {
    const result = validateEnquiry(base, now);
    expect(result).toMatchObject({ ok: true, value: { fullName: "Sok Dara", phone: "+85512345678", email: null, message: null, topic: null } });
  });
  it("accepts property and consultation enquiries", () => {
    expect(validateEnquiry({ ...base, kind: "property", topic: "Availability" }, now).ok).toBe(true);
    expect(validateEnquiry({ ...base, kind: "consultation", propertyId: "", topic: "Buying" }, now).ok).toBe(true);
  });
  it("reports every missing required field", () => {
    expect(Object.keys(errors({ fullName: "", phone: "", preferredContact: "", date: "", time: "", consent: false })).sort())
      .toEqual(["consent", "date", "fullName", "phone", "preferredContact", "time"]);
    expect(errors({ kind: "property", topic: "" }).topic).toBeDefined();
  });
  it("requires consent to be exactly true", () => {
    for (const consent of [false, undefined, "true", 1]) expect(errors({ consent }).consent).toBeDefined();
  });
  it("checks email only when given, and requires it when preferred", () => {
    expect(errors({ email: "not-an-email" }).email).toBeDefined();
    expect(errors({ preferredContact: "email" }).email).toBeDefined();
  });
  it.each(["2026-12-09", "2026-02-30", "soon", "2027-12-01"])("rejects the date %s", (date) => expect(errors({ date }).date).toBeDefined());
  it("uses Cambodia's clock for today", () => {
    expect(nowInPhnomPenh(new Date("2026-12-09T18:00:00Z"))).toEqual({ date: "2026-12-10", time: "01:00" });
    expect(errors({ date: "2026-12-10", time: "09:30" }).time).toContain("passed");
    expect(errors({ date: "2026-12-10", time: "10:30" })).toEqual({});
    expect(errors({ time: "03:00" }).time).toBeDefined();
  });
  it("rejects mismatched or malformed identifiers", () => {
    for (const patch of [{ propertyId: "" }, { propertyId: "1 or 1=1" }, { kind: "consultation" }, { kind: "other" }, { submissionKey: "x" }]) {
      expect(validateEnquiry({ ...base, ...patch }, now).ok, JSON.stringify(patch)).toBe(false);
    }
    expect(validateEnquiry(null, now).ok).toBe(false);
  });
  it("limits lengths and strips control characters", () => {
    expect(errors({ fullName: "a".repeat(121), message: "a".repeat(2001) })).toMatchObject({ fullName: expect.any(String), message: expect.any(String) });
    const result = validateEnquiry({ ...base, fullName: "Sok\u0000 Dara", message: "one\ntwo\u0007" }, now);
    expect(result).toMatchObject({ ok: true, value: { fullName: "Sok Dara", message: "one\ntwo" } });
  });
});

describe("Telegram", () => {
  const config = { enabled: true, token: "123:SECRET", chatId: "9", apiBase: "https://api.telegram.org" };
  const respond = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
  afterEach(() => vi.unstubAllGlobals());

  it("formats only the permitted details", () => {
    const text = formatAlert({
      reference: "UNE-ABC", kind: "viewing", propertyTitle: "The Frangipani Villa",
      preferredDate: "2026-12-12", preferredTime: "14:00:00", submittedAt: "2026-12-10T03:00:00Z", status: "pending",
    });
    expect(text).toBe([
      "UrbanNest: Viewing request", "Reference: UNE-ABC", "Property: The Frangipani Villa",
      "Preferred viewing: 2026-12-12 at 14:00 (Cambodia time)", "Submitted: 10 Dec 2026, 10:00 (Cambodia time)", "Status: Pending",
    ].join("\n"));
  });
  it("is enabled only when switched on and fully configured", () => {
    const env = { TELEGRAM_NOTIFICATIONS_ENABLED: "true", TELEGRAM_BOT_TOKEN: "t", TELEGRAM_CHAT_ID: "c" };
    expect(telegramConfig(env).enabled).toBe(true);
    expect(telegramConfig({ ...env, TELEGRAM_NOTIFICATIONS_ENABLED: "false" }).enabled).toBe(false);
    expect(telegramConfig({ ...env, TELEGRAM_CHAT_ID: "" }).enabled).toBe(false);
  });
  it("only allows a local override of the API address", () => {
    expect(telegramConfig({ TELEGRAM_API_BASE_URL: "http://127.0.0.1:9" }).apiBase).toBe("http://127.0.0.1:9");
    expect(telegramConfig({ TELEGRAM_API_BASE_URL: "https://evil.example" }).apiBase).toBe("https://api.telegram.org");
  });
  it("reports success", async () => {
    const fetch = respond(200, { ok: true });
    vi.stubGlobal("fetch", fetch);
    expect(await sendTelegramMessage(config, "hi")).toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledWith("https://api.telegram.org/bot123:SECRET/sendMessage", expect.objectContaining({ body: JSON.stringify({ chat_id: "9", text: "hi" }) }));
  });
  it("reports failures without leaking the token", async () => {
    vi.stubGlobal("fetch", respond(401, { ok: false, description: "Unauthorized 123:SECRET" }));
    expect(await sendTelegramMessage(config, "hi")).toEqual({ ok: false, error: "HTTP 401: Unauthorized [token]" });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("connect https://api.telegram.org/bot123:SECRET"); }));
    expect(await sendTelegramMessage(config, "hi")).toEqual({ ok: false, error: "Network error" });
  });
});
