import { expect, test } from "@playwright/test";
import { createTestAdmin, database, isLocal, signIn } from "./admin-helpers";

test.skip(!isLocal, "Creates accounts, so it runs against the local database only.");
test.describe.configure({ mode: "serial" });

let admin: Awaited<ReturnType<typeof createTestAdmin>>;
test.beforeAll(async () => { admin = await createTestAdmin(); });
test.afterAll(async () => { await admin?.remove(); });

const protectedPaths = ["/admin", "/admin/properties", "/admin/leads", "/admin/pipeline", "/admin/appointments", "/admin/notifications", "/admin/analytics", "/admin/settings", "/admin/export/leads"];

test("every admin route redirects a visitor to sign in, with nothing private", async ({ page, request }) => {
  for (const path of protectedPaths) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(307);
    expect(response.headers().location, path).toContain("/admin/login");
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Administrator sign in" })).toBeVisible();
});

test("a forged session cookie is not accepted", async ({ page, context }) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: "base64-e30", url: "http://localhost:3100" }]);
  await page.goto("/admin/leads");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("wrong passwords and non-administrators get the same refusal", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Those details were not accepted.")).toBeVisible();

  const email = `e2e-user-${Date.now()}@urbannest.example`;
  const user = await database().auth.admin.createUser({ email, password: admin.password, email_confirm: true });
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(admin.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Those details were not accepted.")).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await database().auth.admin.deleteUser(user.data.user!.id);
});

test("signs in with an httpOnly session and signs out", async ({ page, context }) => {
  await signIn(page, admin);
  await expect(page.getByText("Signed in as E2E Admin")).toBeVisible();
  const session = (await context.cookies()).filter((c) => c.name.startsWith("sb-"));
  expect(session.length).toBeGreaterThan(0);
  expect(session.every((c) => c.httpOnly)).toBe(true);

  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("You have signed out.")).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("an expired or revoked session is sent back to sign in", async ({ page, context }) => {
  await signIn(page, admin);
  await context.clearCookies();
  await page.goto("/admin/leads");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("mobile navigation opens, moves and closes without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, admin);
  await page.getByRole("button", { name: "Open dashboard menu" }).click();
  const menu = page.getByRole("dialog", { name: "Dashboard menu" });
  await expect(menu.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  await menu.getByRole("link", { name: "Leads" }).click();
  await expect(page).toHaveURL(/\/admin\/leads/);
  await expect(menu).toBeHidden();
  await page.goto("/admin");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
