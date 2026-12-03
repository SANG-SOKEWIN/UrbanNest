/**
 * Failure and recovery in the real application. This server reaches the database through
 * a small proxy that the test switches off and on. The database itself is real.
 */
import { createServer, request, type Server } from "node:http";
import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { proxyPort } from "../../playwright.config";

test.describe.configure({ mode: "serial" });

let proxy: Server;
let available = false;

test.beforeAll(async () => {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const target = new URL(process.env.SUPABASE_URL!);
  test.skip(target.protocol !== "http:", "The failure proxy forwards to the local stack only.");

  proxy = createServer((incoming, response) => {
    if (!available) {
      response.writeHead(503, { "content-type": "application/json" }).end('{"message":"unavailable"}');
      return;
    }
    const forward = request(
      { hostname: target.hostname, port: target.port, path: incoming.url, method: incoming.method, headers: incoming.headers },
      (upstream) => {
        response.writeHead(upstream.statusCode!, upstream.headers);
        upstream.pipe(response);
      },
    );
    incoming.pipe(forward);
  });
  await new Promise<void>((resolve) => proxy.listen(proxyPort, "127.0.0.1", resolve));
});

test.afterAll(() => proxy?.close());

test("shows clear errors, never substitute listings", async ({ page }) => {
  available = false;

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Find the place");
  await expect(page.getByText("We can’t load our featured homes right now.")).toBeVisible();
  await expect(page.locator("article")).toHaveCount(0);
  await expect(page.locator("#locations").getByText("View homes")).toHaveCount(4);

  for (const path of ["/properties", "/properties/frangipani-villa"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "We can’t load this page right now." })).toBeVisible();
    await expect(page.locator("article")).toHaveCount(0);
    await expect(page.getByText("Home not found"), "an outage is not a missing listing").toHaveCount(0);
  }

  await page.evaluate(() => localStorage.setItem("urbannest:favorites", '["UN-1042"]'));
  await page.goto("/favorites");
  await expect(page.getByText("We can’t load your saved homes right now.")).toBeVisible();
  await expect(page.getByText("no longer listed")).toHaveCount(0);
});

test("recovers with Try again once the database returns", async ({ page }) => {
  available = false;
  await page.goto("/properties?location=kampot");
  const retry = page.getByRole("button", { name: "Try again" });
  await expect(retry).toBeVisible();
  available = true;
  await retry.click();
  await expect(page.getByRole("status").filter({ hasText: /found/ })).toHaveText("3 homes found");

  available = false;
  await page.evaluate(() => localStorage.setItem("urbannest:favorites", '["UN-1042"]'));
  await page.goto("/favorites");
  await expect(page.getByText("We can’t load your saved homes right now.")).toBeVisible();
  available = true;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator("article")).toHaveCount(1);
});
