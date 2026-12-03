import { expect, test, type Page } from "@playwright/test";

// Instant scrolling, so positions can be measured straight after opening.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const isNarrow = (page: Page) => page.viewportSize()!.width < 1024;

/** The open list must match its field's width, touch its edge and stay inside the window. */
async function expectAnchored(page: Page, name: string) {
  const trigger = page.getByRole("combobox", { name, exact: true });
  const list = page.getByRole("listbox", { name, exact: true });
  await expect(list).toBeVisible();
  await list.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  const [t, l] = [(await trigger.boundingBox())!, (await list.boundingBox())!];
  const height = page.viewportSize()!.height;

  expect(Math.abs(l.width - t.width)).toBeLessThan(1);
  expect(Math.abs(l.x - t.x)).toBeLessThan(1);
  const gapBelow = l.y - (t.y + t.height);
  const gapAbove = t.y - (l.y + l.height);
  expect(Math.abs(gapBelow - 4) < 1.5 || Math.abs(gapAbove - 4) < 1.5).toBe(true);
  expect(l.y).toBeGreaterThanOrEqual(0);
  expect(l.y + l.height).toBeLessThanOrEqual(height);
  // Nothing covers it: the element at its centre belongs to the list.
  expect(await list.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })).toBe(true);
}

test("homepage dropdowns open against their field and close on outside click", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Location", "Property type", "Maximum budget"]) {
    const trigger = page.getByRole("combobox", { name, exact: true });
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expectAnchored(page, name);
    const field = (await trigger.boundingBox())!;
    const list = (await page.getByRole("listbox", { name }).boundingBox())!;
    expect(list.y, `${name} opens below its field`).toBeGreaterThan(field.y);
    await page.mouse.click(2, 100);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("listbox")).toHaveCount(0);
  }
});

test("keyboard: open, move, typeahead, select and cancel", async ({ page }) => {
  await page.goto("/");
  const location = page.getByRole("combobox", { name: "Location" });
  const activeText = () => location.evaluate((el) => document.getElementById(el.getAttribute("aria-activedescendant")!)?.textContent);

  await location.focus();
  await page.keyboard.press("Enter");
  expect(await activeText()).toBe("Anywhere");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  expect(await activeText()).toBe("Siem Reap");
  await page.keyboard.press("Enter");
  await expect(location).toHaveText("Siem Reap");
  await expect(location).toBeFocused();

  await page.keyboard.press("Space");
  await expect(page.getByRole("option", { name: "Siem Reap" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  expect(await activeText()).toBe("Sihanoukville");
  await page.keyboard.press("Escape");
  await expect(location).toHaveText("Siem Reap");
  await expect(location).toHaveAttribute("aria-expanded", "false");

  await page.keyboard.press("k");
  expect(await activeText()).toBe("Kampot");
  await page.keyboard.press("Space");
  await expect(location).toHaveText("Kampot");

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Property type" })).toBeFocused();
});

test("listing filters and sort use the same dropdown, including in the mobile drawer", async ({ page }) => {
  await page.goto("/properties");
  if (isNarrow(page)) await page.getByRole("button", { name: /^Filters/ }).click();
  const names = ["Buy or rent", "Location", "Property type", "Bedrooms", "Bathrooms"];

  for (const name of names) {
    const trigger = page.getByRole("combobox", { name, exact: true });
    await trigger.click();
    await expectAnchored(page, name);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
  }

  if (isNarrow(page)) {
    const drawer = page.getByRole("dialog", { name: "Filters" });
    await expect(drawer, "Escape closes the list but not the drawer").toBeVisible();
    await page.getByRole("combobox", { name: "Location" }).click();
    await page.getByRole("option", { name: "Kampot" }).click();
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  }

  await page.getByRole("combobox", { name: "Sort by" }).click();
  await expectAnchored(page, "Sort by");
});

test("no native dropdowns remain", async ({ page }) => {
  for (const path of ["/", "/properties"]) {
    await page.goto(path);
    await expect(page.locator("select")).toHaveCount(0);
  }
});
