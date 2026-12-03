import { expect, test } from "@playwright/test";
import { createTestAdmin, database, isLocal, signIn } from "./admin-helpers";

test.skip(!isLocal, "Creates listings, so it runs against the local database only.");
test.describe.configure({ mode: "serial" });

const title = "Browser Test Pavilion";
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
test.beforeAll(async () => { admin = await createTestAdmin(); });
test.afterAll(async () => {
  await database().from("properties").delete().like("slug", "browser-test-pavilion%");
  await database().from("amenities").delete().eq("name", "Test amenity");
  await admin?.remove();
});

test("create, upload, publish, edit and archive a listing", async ({ page, browser }) => {
  await signIn(page, admin);
  await page.goto("/admin/properties/new");
  await page.getByRole("button", { name: "Save listing" }).click();
  await expect(page.getByText("Enter a name.")).toBeVisible();

  await page.getByLabel("Name", { exact: true }).fill(title);
  await page.getByLabel("District").fill("Test Quarter");
  await page.getByLabel("Sale price (USD)").fill("123000");
  await page.getByLabel("Bedrooms").fill("2");
  await page.getByLabel("Bathrooms").fill("1");
  await page.getByLabel("Floor area (m²)").fill("90");
  await page.getByLabel("Description", { exact: true }).fill("A fictional listing made by a test.");
  await page.getByLabel("Amenities").fill("Parking\nTest amenity");

  await page.getByLabel("Add an image").setInputFiles({ name: "fake.png", mimeType: "image/png", buffer: Buffer.from("<script>") });
  await expect(page.getByText("Only JPEG, PNG and WebP images are accepted.")).toBeVisible();
  await page.getByLabel("Add an image").setInputFiles("public/images/locations/kampot.jpg");
  await page.getByLabel("Image 1 description (cover)").fill("Test photograph");
  await page.getByRole("button", { name: "Save listing" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  const publicPath = "/properties/browser-test-pavilion";
  expect((await visitor.goto(publicPath))?.status(), "drafts are private").toBe(404);
  await page.getByRole("link", { name: "Preview" }).click();
  await expect(page.getByText("A fictional listing made by a test.")).toBeVisible();
  await page.getByRole("link", { name: "Back to editing" }).click();

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();
  expect((await visitor.goto(publicPath))?.status(), "published without a deployment").toBe(200);
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect.poll(() => visitor.locator("img").first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);

  await page.getByLabel("Sale price (USD)").fill("150000");
  await page.getByRole("button", { name: "Save listing" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByText("$150,000").first()).toBeVisible();

  await page.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByRole("button", { name: "Restore as draft" })).toBeVisible();
  expect((await visitor.goto(publicPath))?.status()).toBe(404);

  await page.goto("/admin/properties?q=pavilion&publication=archived");
  await expect(page.getByRole("link", { name: title })).toBeVisible();
});
