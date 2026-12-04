/** The concierge on desktop, tablet and mobile. Gemini is a local stand-in. */
import { existsSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { geminiPort } from "../../playwright.config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const isLocal = /\/\/(127\.0\.0\.1|localhost)[:/]/.test(process.env.SUPABASE_URL ?? "");
test.skip(!isLocal, "Spends the usage counters, so it runs against the local database only.");

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

async function open(page: Page, ai: "accept" | "decline" = "accept", path = "/") {
  await page.goto(path);
  await page.getByRole("button", { name: "Open UrbanNest Concierge" }).click();
  const panel = page.getByRole("dialog", { name: "UrbanNest Concierge" });
  await panel.getByRole("button", { name: ai === "accept" ? /I am 18 or older/ : "Use basic search only" }).click();
  return panel;
}
const say = async (panel: ReturnType<Page["getByRole"]>, message: string) => {
  await panel.getByRole("textbox").fill(message);
  await panel.getByRole("textbox").press("Enter");
};
const sent = async (page: Page): Promise<string[]> => (await page.request.get(`http://127.0.0.1:${geminiPort}/requests`)).json();

test("nothing goes to the AI without agreement", async ({ page }, info) => {
  const marker = `declined villa ${info.project.name}`;
  const panel = await open(page, "decline");
  await say(panel, `${marker} in Phnom Penh to buy`);
  await expect(panel.getByRole("heading", { name: "The Frangipani Villa" })).toBeVisible();
  await expect(panel.getByText("Your messages are not sent to Google")).toBeVisible();
  expect((await sent(page)).join()).not.toContain(marker);
});

test("an English request returns database listings with working actions", async ({ page }) => {
  const panel = await open(page);
  await panel.getByRole("button", { name: "Find a villa in Phnom Penh under $700,000" }).click();
  await expect(panel.getByText("AI understanding is on")).toBeVisible();
  await expect(panel.getByRole("heading", { name: "The Frangipani Villa" })).toBeVisible();
  await expect(panel.getByText("$685,000", { exact: true })).toBeVisible();

  const heart = panel.getByRole("button", { name: "Save The Frangipani Villa to favorites" });
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");

  await panel.getByRole("button", { name: "Request viewing" }).click();
  const form = page.getByRole("dialog", { name: "Request a viewing" });
  await expect(form.getByLabel("Notes (optional)")).toHaveValue(/I am looking for villas for sale in Phnom Penh up to \$700,000\./);
  await expect(form.getByLabel("Full name")).toHaveValue("");
  await expect(form.getByRole("checkbox")).not.toBeChecked();
  await page.keyboard.press("Escape");
  await expect(form).toBeHidden();
  await expect(panel, "closing the form keeps the conversation").toBeVisible();

  await panel.getByRole("link", { name: /View home ?: The Frangipani Villa/ }).click();
  await expect(page).toHaveURL("/properties/frangipani-villa");
});

test("the open panel adds no second page banner", async ({ page }) => {
  await open(page, "decline");
  await expect(page.getByRole("banner", { includeHidden: true })).toHaveCount(1);
});

test("public mode keeps the tester code optional and out of the way", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open UrbanNest Concierge" }).click();
  const panel = page.getByRole("dialog", { name: "UrbanNest Concierge" });
  const field = panel.getByLabel("Authorised tester code");
  await expect(field).toBeHidden();
  await panel.locator("summary").click();
  await expect(field).toBeVisible();
});

test("replies in Khmer, and the language can be switched", async ({ page }) => {
  const panel = await open(page);
  await say(panel, "រកវីឡានៅភ្នំពេញ");
  await expect(panel.getByText(/រកឃើញ 1/)).toBeVisible();
  await expect(panel.getByRole("button", { name: "English" })).toBeVisible();
  const font = await panel.getByText(/រកឃើញ 1/).evaluate((e) => getComputedStyle(e).fontFamily);
  expect(font).toContain("Noto Sans Khmer");
  await panel.getByRole("button", { name: "English" }).click();
  await expect(panel.getByRole("textbox", { name: "Describe the home you want" })).toBeVisible();
});

test("each reply keeps its language, and Khmer is not letter-spaced", async ({ page }) => {
  const panel = await open(page);
  await say(panel, "villa in Phnom Penh to buy");
  await expect(panel.getByRole("button", { name: "Request viewing" })).toBeVisible();
  await say(panel, "រកវីឡានៅភ្នំពេញ");
  const khmer = panel.getByRole("button", { name: "ស្នើសុំមើលផ្ទះ" });
  await expect(khmer).toBeVisible();
  expect(await khmer.evaluate((e) => getComputedStyle(e).letterSpacing)).toBe("normal");
  await expect(panel.getByRole("button", { name: "Request viewing" }), "the earlier English card").toBeVisible();
  await say(panel, "villa in Phnom Penh to buy");
  await expect(panel.getByRole("textbox", { name: "Describe the home you want" })).toBeVisible();
  await expect(khmer, "the earlier Khmer card").toBeVisible();
});

test("keeps working through outages and unreadable answers", async ({ page }) => {
  const panel = await open(page);
  await say(panel, "outage: apartments to rent in Siem Reap");
  await expect(panel.getByText("AI is temporarily unavailable")).toBeVisible();
  await expect(panel.getByRole("heading", { name: "Wat Bo Garden Apartment" })).toBeVisible();
  await say(panel, "garbled: in Kampot");
  await expect(panel.getByRole("heading", { name: "Old Town Shophouse Apartment" })).toBeVisible();
});

test("personal details are not sent, and guided search needs no typing", async ({ page }) => {
  const panel = await open(page);
  await say(panel, "buy a house, call me on 012 987 654");
  await expect(panel.getByText("was not sent to the AI")).toBeVisible();
  expect((await sent(page)).join()).not.toContain("987 654");

  await panel.getByRole("button", { name: "Start over" }).click();
  await panel.getByRole("button", { name: "Guided search" }).click();
  const guide = panel.getByRole("form", { name: "Guided search" });
  for (const [label, option] of [["Buy or rent", "Rent"], ["Location", "Kampot"]]) {
    await guide.getByRole("combobox", { name: label }).click();
    await guide.getByRole("option", { name: option }).click();
  }
  await guide.getByRole("button", { name: "Show homes" }).click();
  await expect(panel.getByRole("heading", { name: "The Verandah House" })).toBeVisible();
});

test("fits the screen: full screen on phones, a corner panel otherwise", async ({ page }) => {
  const panel = await open(page, "decline", "/properties");
  await say(panel, "Compare properties in Kampot and Siem Reap");
  await expect(panel.getByRole("heading", { name: "Kampot" })).toBeVisible();
  const view = page.viewportSize()!;
  const box = (await panel.boundingBox())!;
  if (view.width < 640) expect([Math.round(box.width), Math.round(box.height)]).toEqual([view.width, view.height]);
  else expect(box.width).toBeLessThan(420);
  expect(await panel.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  await panel.getByRole("button", { name: "Close concierge" }).click();
  await expect(page.getByRole("button", { name: "Open UrbanNest Concierge" })).toBeFocused();
});
