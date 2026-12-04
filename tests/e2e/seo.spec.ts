/** Search and sharing metadata. Read-only. */
import { expect, test } from "@playwright/test";

const meta = (html: string, name: string) => new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`).exec(html)?.[1];
const canonical = (html: string) => /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];

test("public pages have canonical addresses and say they are fictional", async ({ request }) => {
  for (const path of ["/", "/properties", "/properties/frangipani-villa", "/privacy", "/credits"]) {
    const html = await (await request.get(path)).text();
    expect(canonical(html), path).toMatch(path === "/" ? /vercel\.app\/?$/ : new RegExp(`${path}$`));
    expect(meta(html, "og:site_name"), path).toContain("fictional demo");
    expect(meta(html, "og:image"), path).toMatch(/^https:\/\//);
    expect(meta(html, "robots"), path).toBeUndefined();
  }
  expect(canonical(await (await request.get("/properties?status=rent&page=2")).text())).toMatch(/\/properties$/);
});

test("structured data describes a website and breadcrumbs, never a business or offer", async ({ page }) => {
  for (const [path, type] of [["/", "WebSite"], ["/properties/frangipani-villa", "BreadcrumbList"]]) {
    await page.goto(path);
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(blocks.map((b) => JSON.parse(b)["@type"])).toEqual([type]);
  }
});

test("the sitemap lists public pages only, and private or personal views are not indexed", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/properties/frangipani-villa");
  expect(sitemap).not.toMatch(/\/(admin|demo|favorites|api)\b/);
  expect(await (await request.get("/robots.txt")).text()).toContain("sitemap.xml");
  for (const path of ["/favorites", "/demo/admin", "/admin/login"]) {
    expect(meta(await (await request.get(path)).text(), "robots"), path).toContain("noindex");
  }
});

test("each public page has one main heading", async ({ page }) => {
  for (const path of ["/", "/properties", "/properties/frangipani-villa", "/favorites", "/privacy", "/credits", "/no-such-page"]) {
    await page.goto(path);
    await expect(page.locator("h1"), path).toHaveCount(1);
  }
});
