/** The public demo dashboard, on every screen size. */
import { expect, test } from "@playwright/test";

const sections = ["", "/properties", "/leads", "/leads/demo-1", "/pipeline", "/appointments", "/appointments?view=calendar", "/notifications", "/analytics", "/settings"];

test("every section shows fictional, read-only data and fits the screen", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const writes: string[] = [];
  page.on("request", (r) => r.method() !== "GET" && writes.push(r.url()));

  for (const section of sections) {
    const response = await page.goto(`/demo/admin${section}`);
    expect(response?.status(), section).toBe(200);
    await expect(page.getByText("Public demo.")).toBeVisible();
    await expect(page.locator("main h1")).toBeVisible();
    // No way to change anything: only GET filter forms exist.
    await expect(page.locator('main form[method="post"], main button[name="intent"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^(Save|Retry|Add note|Record contact|Confirm|Sign out)/ })).toHaveCount(0);
    await expect(page.locator("select"), "no native dropdowns").toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), section).toBeLessThanOrEqual(0);
  }
  expect(writes).toEqual([]);
  expect(errors).toEqual([]);
});

test("is linked from the website footer and does not open the real dashboard", async ({ page, context }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "CRM demo" }).click();
  await expect(page).toHaveURL("/demo/admin");
  expect(await context.cookies()).toEqual([]);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("filters work", async ({ page }) => {
  await page.goto("/demo/admin/leads?status=closed");
  await expect(page.getByRole("cell", { name: /DEMO-/ }).first()).toBeVisible();
  await expect(page.locator("tbody").getByText("New", { exact: true })).toHaveCount(0);
});
