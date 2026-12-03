import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { createTestAdmin, isLocal, signIn } from "./admin-helpers";
import { createLead, removeLeads } from "./admin-seed";

test.skip(!isLocal, "Creates records, so it runs against the local database only.");

const NAME = "=Export Test";
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
let reference = "";
test.beforeAll(async () => {
  admin = await createTestAdmin();
  await removeLeads(NAME);
  reference = (await createLead(NAME, "consultation")).reference;
});
test.afterAll(async () => {
  await removeLeads(NAME);
  await admin?.remove();
});

test("analytics reflects the records and export is private and safe", async ({ page, request }) => {
  expect((await request.get("/admin/export/leads", { maxRedirects: 0 })).status()).toBe(307);
  await signIn(page, admin);
  await page.goto("/admin/analytics");
  await expect(page.getByText("Lead to closed")).toBeVisible();
  await expect(page.locator(".recharts-surface").first()).toBeVisible();
  await page.goto("/admin/analytics?from=2020-01-01&to=2020-01-31");
  await expect(page.getByText("No data").first()).toBeVisible();

  await page.goto(`/admin/leads?q=${reference}`);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export CSV" }).click();
  const csv = await readFile(await (await download).path(), "utf8");
  expect(csv.trim().split("\r\n")).toHaveLength(2);
  expect(csv).toContain(`"'=Export Test"`);
  expect(csv).toContain(reference);
});
