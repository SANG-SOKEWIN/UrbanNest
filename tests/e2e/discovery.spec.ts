import { expect, test, type Locator, type Page } from "@playwright/test";

const isNarrow = (page: Page) => page.viewportSize()!.width < 1024;
const count = (page: Page) => page.getByRole("status").filter({ hasText: /found/ });

async function choose(scope: Page | Locator, label: string, option: string) {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await scope.getByRole("option", { name: option, exact: true }).click();
}

/** Fails a test on any console error or uncaught exception, including hydration mismatches. */
let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !m.text().includes("404") && errors.push(m.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

test("homepage search opens filtered results", async ({ page }) => {
  await page.goto("/");
  const form = page.getByRole("search", { name: "Property search" });
  await form.getByText("Rent", { exact: true }).click();
  await choose(form, "Location", "Phnom Penh");
  await choose(form, "Maximum budget", "$1,000 / month");
  await form.getByRole("button", { name: "Search homes" }).click();
  await expect(page).toHaveURL("/properties?status=rent&location=phnom-penh&max=1000");
  await expect(count(page)).toHaveText("2 homes found");
});

test("destination and featured cards navigate", async ({ page }) => {
  await page.goto("/");
  await page.locator("#locations a", { hasText: "Kampot" }).click();
  await expect(page).toHaveURL("/properties?location=kampot");
  await expect(count(page)).toHaveText("3 homes found");
  await page.goto("/");
  await page.locator("#properties").getByRole("link", { name: /View home ?: The Frangipani Villa/ }).click();
  await expect(page).toHaveURL("/properties/frangipani-villa");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Frangipani Villa");
});

test("filters combine, persist in the URL, survive reload and back, and clear", async ({ page }) => {
  await page.goto("/properties");
  await expect(count(page)).toHaveText("18 homes found");
  const narrow = isNarrow(page);
  const scope = narrow ? page.getByRole("dialog", { name: "Filters" }) : page.getByRole("search", { name: "Filter properties" });
  const open = async () => { if (narrow) await page.getByRole("button", { name: /^Filters/ }).click(); };

  await open();
  await choose(scope, "Buy or rent", "Buy");
  await choose(scope, "Location", "Phnom Penh");
  await choose(scope, "Bedrooms", "4 or more");
  await scope.getByLabel(/Min price/).fill("300000");
  await scope.getByLabel(/Min price/).press("Enter");
  if (narrow) await scope.getByRole("button", { name: "Apply filters" }).click();

  const url = "/properties?status=sale&location=phnom-penh&min=300000&beds=4";
  await expect(page).toHaveURL(url);
  await expect(count(page)).toHaveText("2 homes found");

  await page.reload();
  await expect(count(page)).toHaveText("2 homes found");
  await open();
  await expect(scope.getByRole("combobox", { name: "Location" })).toHaveText("Phnom Penh");
  await expect(scope.getByLabel(/Min price/)).toHaveValue("300000");
  if (narrow) await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL("/properties");
  await page.goBack();
  await expect(page).toHaveURL(url);
  await expect(count(page)).toHaveText("2 homes found");
});

test("text search, sorting, empty state and load more", async ({ page }) => {
  await page.goto("/properties");
  const cards = page.locator("article h2");
  await expect(cards).toHaveCount(9);
  await page.getByRole("link", { name: "Load more homes" }).click();
  await expect(cards).toHaveCount(18);
  await expect(page).toHaveURL("/properties?page=2");

  await choose(page, "Sort by", "Price: low to high");
  await expect(page).toHaveURL("/properties?sort=price-asc");
  await expect(cards.first()).toHaveText("The Peninsula Loft");
  await choose(page, "Sort by", "Price: high to low");
  await expect(cards.first()).toHaveText("The Frangipani Villa");

  const box = page.getByRole("searchbox");
  await box.fill("kampot");
  await box.press("Enter");
  await expect(count(page)).toHaveText("3 homes found");
  await box.fill("atlantis");
  await box.press("Enter");
  await expect(page.getByRole("heading", { name: "No homes match that search." })).toBeVisible();
  await page.getByRole("button", { name: "View all homes" }).click();
  await expect(count(page)).toHaveText("18 homes found");
});

test("favorites persist, never duplicate and handle removed listings", async ({ page }) => {
  await page.goto("/favorites");
  await expect(page.getByRole("heading", { name: "No saved homes yet." })).toBeVisible();

  await page.goto("/properties/frangipani-villa");
  const save = page.getByRole("complementary").getByRole("button", { name: /to favorites/ });
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("saved-count").filter({ visible: true })).toHaveText("1");

  await page.evaluate(() => localStorage.setItem("urbannest:favorites", '["UN-1042","UN-1042","UN-GONE"]'));
  await page.goto("/favorites");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.getByText("One saved home is no longer listed.")).toBeVisible();
  await page.getByRole("button", { name: "Remove from saved" }).click();
  expect(await page.evaluate(() => localStorage.getItem("urbannest:favorites"))).toBe('["UN-1042"]');

  await page.getByRole("button", { name: "Save The Frangipani Villa to favorites" }).click();
  await expect(page.getByRole("heading", { name: "No saved homes yet." })).toBeVisible();
});

test("heart on a card saves without leaving the page", async ({ page }) => {
  await page.goto("/properties");
  const heart = page.getByRole("button", { name: "Save Gulf View Villa to favorites" });
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL("/properties");
});

test("detail page: gallery, share and honest enquiry dialogs", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
  await page.goto("/properties/frangipani-villa");

  await expect(page.getByText("Photo 1 of 5").first()).toBeVisible();
  await page.getByRole("button", { name: "Next photo" }).first().click();
  await expect(page.getByText("Photo 2 of 5").first()).toBeVisible();
  await page.getByRole("button", { name: /^Show photo 5/ }).click();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("Photo 1 of 5").first()).toBeVisible();
  await page.getByRole("button", { name: "Enlarge" }).click();
  await expect(page.getByRole("dialog", { name: "Photo 1 of 5" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Share" }).click();
  await expect(page.getByText("Link copied to your clipboard.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("/properties/frangipani-villa");

  for (const name of ["Request a viewing", "Contact an agent"]) {
    await page.getByRole("button", { name }).click();
    const dialog = page.getByRole("dialog", { name });
    await expect(dialog.getByText("Online submissions are not live yet.")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Sending not yet available" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
});

test("invalid property addresses return a designed 404", async ({ page }) => {
  const response = await page.goto("/properties/no-such-home");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("404 · Home not found")).toBeVisible();
  await page.getByRole("link", { name: "Browse all homes" }).click();
  await expect(page).toHaveURL("/properties");
});

test("navigation marks the current page", async ({ page }) => {
  await page.goto("/properties/frangipani-villa");
  if (isNarrow(page)) await page.getByRole("button", { name: "Open menu" }).click();
  const nav = page.getByRole("navigation", { name: isNarrow(page) ? "Mobile" : "Main" });
  await expect(nav.getByRole("link", { name: "Properties" })).toHaveAttribute("aria-current", "page");
});

test("no page scrolls sideways", async ({ page }) => {
  for (const width of [page.viewportSize()!.width, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/properties?status=rent", "/properties/diamond-island-corner-apartment", "/favorites", "/properties/nope"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("a typed price is applied without pressing Enter", async ({ page }) => {
  await page.goto("/properties?status=rent");
  if (isNarrow(page)) await page.getByRole("button", { name: /^Filters/ }).click();
  const scope = isNarrow(page) ? page.getByRole("dialog", { name: "Filters" }) : page.getByRole("search", { name: "Filter properties" });
  await scope.getByLabel(/Max price/).fill("600");
  if (isNarrow(page)) await scope.getByRole("button", { name: "Apply filters" }).click();
  else await scope.getByLabel(/Max price/).blur();
  await expect(page).toHaveURL("/properties?status=rent&max=600");
  await expect(count(page)).toHaveText("3 homes found");
});

test("homepage consultation button opens a dialog that cannot send", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Request a consultation" }).click();
  const dialog = page.getByRole("dialog", { name: "Request a consultation" });
  await expect(dialog.getByRole("button", { name: "Sending not yet available" })).toBeDisabled();
});
