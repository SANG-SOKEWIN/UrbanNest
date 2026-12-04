/** The concierge must have no route to customer records or administrative code. */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const dir = "src/lib/concierge";
const sources = readdirSync(dir).map((file) => [file, readFileSync(`${dir}/${file}`, "utf8")] as const);

describe("concierge boundary", () => {
  it("imports no administrative, enquiry or session code", () => {
    for (const [file, code] of sources) expect(code, file).not.toMatch(/from "@\/lib\/(admin|enquiries\/(service|notifications|telegram|actions))/);
  });

  it("uses the privileged key only to count requests, and reads no table directly", () => {
    for (const [file, code] of sources) {
      if (file !== "quota.ts") expect(code, file).not.toMatch(/SUPABASE_SECRET_KEY|privateDatabase/);
      expect(code, file).not.toMatch(/\.from\(\s*["'](leads|viewing_requests|notification_logs|agent_profiles|lead_events)/);
      expect([...code.matchAll(/\.rpc\(\s*["'](\w+)/g)].map((m) => m[1]), file).toEqual(file === "quota.ts" ? ["consume_ai_quota"] : []);
    }
  });
});
