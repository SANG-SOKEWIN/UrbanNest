/**
 * Enquiry forms in the browser. Database writes go to the real local database;
 * Telegram is a local stand-in (tests/e2e/telegram-stub.mjs).
 */
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { accessCode, retrySecret, telegramPort } from "../../playwright.config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.SUPABASE_URL ?? "";
const isLocal = /\/\/(127\.0\.0\.1|localhost)[:/]/.test(url);
const database = () => createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

const NAME = "Browser Test Visitor";

async function choose(dialog: Locator, label: string, option: string) {
  await dialog.getByRole("combobox", { name: label }).click();
  await dialog.getByRole("option", { name: option, exact: true }).click();
}

async function open(page: Page, button: string, path = "/properties/frangipani-villa") {
  await page.goto(path);
  await page.getByRole("button", { name: button }).click();
  return page.getByRole("dialog", { name: button });
}

async function fillContact(dialog: Locator) {
  await dialog.getByLabel("Full name").fill(NAME);
  await dialog.getByLabel("Phone number").fill("012 345 678");
  await dialog.getByRole("checkbox").check();
}

async function useCode(dialog: Locator, code = accessCode) {
  await dialog.getByText("I am an authorised tester").click();
  await dialog.getByLabel("Tester access code").fill(code);
}

const tomorrow = () => new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
const leadsNamed = async (name: string) => (await database().from("leads").select("reference, kind, status, phone").eq("full_name", name)).data!;

test("shows accessible inline errors and focuses the first one", async ({ page }) => {
  const dialog = await open(page, "Request a viewing");
  await dialog.getByRole("button", { name: "Request viewing" }).click();
  for (const message of ["Enter your full name.", "Enter a phone number.", "Choose a preferred date.", "Choose a preferred time.", "We need your consent"]) {
    await expect(dialog.getByText(message)).toBeVisible();
  }
  await expect(dialog.getByLabel("Full name")).toBeFocused();
  await expect(dialog.getByLabel("Full name")).toHaveAttribute("aria-invalid", "true");

  await dialog.getByLabel("Phone number").fill("12");
  await dialog.getByLabel("Email (optional)").fill("nope");
  await dialog.getByLabel("Preferred date").fill("2020-01-01");
  await dialog.getByRole("button", { name: "Request viewing" }).click();
  await expect(dialog.getByText("Enter a Cambodian number")).toBeVisible();
  await expect(dialog.getByText("Enter a valid email address")).toBeVisible();
  await expect(dialog.getByText("Choose today or a later date.")).toBeVisible();
});

test("demo mode saves nothing and says so", async ({ page }) => {
  const dialog = await open(page, "Request a consultation", "/");
  await choose(dialog, "Enquiry type", "Buying");
  await fillContact(dialog);
  await dialog.getByLabel("Full name").fill("Demo Only Visitor");
  await dialog.getByRole("button", { name: "Send enquiry" }).click();
  await expect(dialog.getByRole("heading", { name: "Thank you for trying the demo." })).toBeVisible();
  await expect(dialog.getByText("Nothing was saved or sent")).toBeVisible();
  await expect(dialog.getByText("Reference")).toHaveCount(0);
  if (isLocal) expect(await leadsNamed("Demo Only Visitor")).toEqual([]);
});

test("a wrong access code is rejected", async ({ page }) => {
  test.skip(!isLocal, "writes rate-limit rows");
  const dialog = await open(page, "Contact an agent");
  await choose(dialog, "Enquiry type", "Availability");
  await fillContact(dialog);
  await useCode(dialog, "wrong-code-wrong-code");
  await dialog.getByRole("button", { name: "Send enquiry" }).click();
  // Five wrong codes per quarter hour are allowed, so repeated runs may hit the limit.
  await expect(dialog.getByText(/That access code isn’t right|Too many attempts/)).toBeVisible();
});

test.describe("authorised submissions", () => {
  test.skip(!isLocal, "Saves records, so it runs against the local database only.");
  test.describe.configure({ mode: "serial" });

  test.afterAll(async ({}, info) => {
    await database().from("leads").delete().like("full_name", `${NAME} ${info.project.name}%`);
  });

  const cases = [
    { button: "Contact an agent", send: "Send enquiry", kind: "property", label: "Property enquiry", topic: "Price and terms", path: "/properties/frangipani-villa" },
    { button: "Request a consultation", send: "Send enquiry", kind: "consultation", label: "Consultation request", topic: "Renting", path: "/" },
    { button: "Request a viewing", send: "Request viewing", kind: "viewing", label: "Viewing request", topic: null, path: "/properties/frangipani-villa" },
  ];

  for (const c of cases) {
    test(`${c.kind}: saves once, confirms with a reference and alerts`, async ({ page, request }, info) => {
      const name = `${NAME} ${info.project.name} ${c.kind}`;
      const dialog = await open(page, c.button, c.path);
      if (c.topic) await choose(dialog, "Enquiry type", c.topic);
      await fillContact(dialog);
      await dialog.getByLabel("Full name").fill(name);
      if (c.kind === "viewing") {
        await dialog.getByLabel("Preferred date").fill(tomorrow());
        await choose(dialog, "Preferred time", "10:30");
      }
      await useCode(dialog);
      await dialog.getByRole("button", { name: c.send }).dblclick();

      await expect(dialog.getByRole("heading", { name: "Thank you." })).toBeVisible();
      await expect(dialog.getByText(c.label)).toBeVisible();
      await expect(dialog.getByText("Pending confirmation")).toBeVisible();
      if (c.kind !== "consultation") await expect(dialog.getByText("The Frangipani Villa", { exact: true }).last()).toBeVisible();
      if (c.kind === "viewing") await expect(dialog.getByText("It is not a confirmed appointment.")).toBeVisible();

      const rows = await leadsNamed(name);
      expect(rows, "a double click creates one record").toHaveLength(1);
      expect(rows[0]).toMatchObject({ kind: c.kind, status: "new", phone: "+85512345678" });
      await expect(dialog.getByText(rows[0].reference)).toBeVisible();

      const messages: string[] = await (await request.get(`http://127.0.0.1:${telegramPort}/messages`)).json();
      const alerts = messages.filter((m) => m.includes(rows[0].reference));
      expect(alerts).toHaveLength(1);
      expect(alerts[0]).not.toContain(name);
      expect(alerts[0]).not.toContain("345678");

      await dialog.getByRole("link", { name: "Return to properties" }).click();
      await expect(page).toHaveURL("/properties");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  }
});

test("the retry endpoint requires its secret", async ({ request }) => {
  expect((await request.post("/api/notifications/retry")).status()).toBe(401);
  expect((await request.post("/api/notifications/retry", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
  expect((await request.get("/api/notifications/retry")).status()).toBe(405);
  test.skip(!isLocal, "retrying changes records");
  const ok = await request.post("/api/notifications/retry", { headers: { authorization: `Bearer ${retrySecret}` } });
  expect(ok.status()).toBe(200);
});

test("form fits a narrow phone without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const dialog = await open(page, "Request a viewing");
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  await dialog.getByRole("button", { name: "Request viewing" }).scrollIntoViewIfNeeded();
  await expect(dialog.getByRole("button", { name: "Request viewing" })).toBeInViewport();
});
