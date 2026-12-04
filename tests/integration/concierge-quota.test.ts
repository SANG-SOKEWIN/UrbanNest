/** Usage limits and their privacy, in the real local database. */
import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { anonClient, serviceClient } from "./helpers";

const service = serviceClient();
beforeEach(async () => { await service.from("ai_usage").delete().neq("bucket", ""); });

const take = async (visitor: string, limits: { visitor?: number; pool?: number; minute?: number; name?: string } = {}) =>
  (await service.rpc("consume_ai_quota", { p_visitor: visitor, p_visitor_limit: limits.visitor ?? 100, p_pool: limits.name ?? "public", p_pool_limit: limits.pool ?? 100, p_minute_limit: limits.minute ?? 100 })).data;

describe("AI usage limits", () => {
  it("limits each visitor and the whole day", async () => {
    expect([await take("a", { visitor: 2 }), await take("a", { visitor: 2 }), await take("a", { visitor: 2 })]).toEqual([true, true, false]);
    expect(await take("b", { visitor: 2, pool: 3 })).toBe(true);
    expect(await take("c", { pool: 3 })).toBe(false);
  });
  it("keeps the tester allowance separate, and a zero budget allows nothing", async () => {
    expect(await take("a", { pool: 1 })).toBe(true);
    expect(await take("b", { pool: 1 })).toBe(false);
    expect(await take("b", { pool: 1, name: "tester" })).toBe(true);
    expect(await take("d", { pool: 0, name: "other" })).toBe(false);
  });
  it("limits requests per minute", async () => {
    await take("a", { minute: 1 });
    expect(await take("b", { minute: 1 })).toBe(false);
  });
  it("cannot be overspent by simultaneous requests", async () => {
    const results = await Promise.all(Array.from({ length: 12 }, () => take(randomUUID(), { pool: 5 })));
    expect(results.filter(Boolean)).toHaveLength(5);
  });
  it("is closed to visitors", async () => {
    const anon = anonClient();
    expect((await anon.from("ai_usage").select("*")).error?.code).toBe("42501");
    expect((await anon.rpc("consume_ai_quota", { p_visitor: "x", p_visitor_limit: 999, p_pool: "public", p_pool_limit: 999, p_minute_limit: 999 })).error?.code).toBe("42501");
  });
});
