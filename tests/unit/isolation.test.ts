/** Structural guarantees, checked from the source: demo isolation and action authorization. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function resolve(from: string, specifier: string) {
  const base = specifier.startsWith("@/") ? `src/${specifier.slice(2)}`
    : specifier.startsWith("@scripts/") ? `scripts/${specifier.slice(9)}`
    : specifier.startsWith(".") ? join(from, "..", specifier) : null;
  if (!base) return specifier;
  return [".ts", ".tsx", "/index.ts"].map((e) => base + e).find(existsSync) ?? base;
}

/** Every module reachable at run time (type-only imports are erased). */
function graph(entry: string, seen = new Set<string>()): Set<string> {
  if (seen.has(entry)) return seen;
  seen.add(entry);
  if (!existsSync(entry)) return seen;
  for (const match of readFileSync(entry, "utf8").matchAll(/^(?:import|export)\s+(?!type\s)[^;]*?from\s+"([^"]+)"/gms)) {
    graph(resolve(entry, match[1]), seen);
  }
  return seen;
}

describe("public demo dashboard", () => {
  const modules = [...graph("src/app/demo/admin/[[...path]]/page.tsx"), ...graph("src/app/demo/admin/layout.tsx")];

  it("is analysed", () => expect(modules).toContain("src/lib/demo/data.ts"));
  it("cannot reach a database, a session, an action or Telegram", () => {
    const forbidden = /supabase|lib\/admin\/(auth|data|session|events|property-record)|actions|lib\/enquiries\/(service|server|notifications|telegram)|lib\/properties|database/;
    expect(modules.filter((m) => forbidden.test(m))).toEqual([]);
  });
});

describe("administrative server code", () => {
  const files = readdirSync("src/lib/admin").filter((f) => f.endsWith("actions.ts") && f !== "auth-actions.ts");

  it.each(files)("every exported action in %s requires an administrator", (file) => {
    const functions = readFileSync(`src/lib/admin/${file}`, "utf8").split(/^export async function /m).slice(1);
    expect(functions.length).toBeGreaterThan(0);
    for (const body of functions) expect(body, body.slice(0, 40)).toContain("await requireAdmin()");
  });
  it("every dashboard page authorizes for itself", () => {
    const pages = (readdirSync("src/app/admin/(dash)", { recursive: true }) as string[]).filter((f) => f.endsWith("page.tsx"));
    expect(pages.length).toBeGreaterThan(8);
    for (const page of pages) expect(readFileSync(`src/app/admin/(dash)/${page}`, "utf8"), page).toContain("requireAdmin()");
  });
});
