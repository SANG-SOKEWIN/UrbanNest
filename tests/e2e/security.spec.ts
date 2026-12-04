/** Response headers and closed endpoints. Read-only. */
import { expect, test } from "@playwright/test";

test("every response carries the security headers", async ({ request }) => {
  for (const path of ["/", "/properties", "/demo/admin", "/admin/login"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});

test("exports and notification retries refuse anonymous callers", async ({ request }) => {
  for (const kind of ["leads", "appointments"]) {
    const response = await request.get(`/admin/export/${kind}`, { maxRedirects: 0 });
    expect([307, 401]).toContain(response.status());
    expect(response.headers()["content-type"] ?? "").not.toContain("csv");
  }
  expect((await request.post("/api/notifications/retry")).status()).toBe(401);
  expect((await request.post("/api/notifications/retry", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
});
