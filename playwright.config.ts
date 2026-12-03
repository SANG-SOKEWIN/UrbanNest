import { defineConfig, devices } from "@playwright/test";

const port = 3100;
/** A second server whose database address is controlled by the failure tests. */
const failurePort = 3101;
export const proxyPort = 3199;

/**
 * Runs against a production build using the locally installed Google Chrome.
 * `npm run test:e2e` builds first. The main server reads Supabase settings from .env.local.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, channel: "chrome" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } }, testIgnore: /database-failure/ },
    { name: "tablet", use: { viewport: { width: 820, height: 1180 }, hasTouch: true }, testIgnore: /database-failure/ },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" }, testIgnore: /database-failure/ },
    { name: "database-failure", testMatch: /database-failure/, use: { baseURL: `http://localhost:${failurePort}` } },
  ],
  webServer: [
    { command: `npm run start -- -p ${port}`, url: `http://localhost:${port}/credits`, reuseExistingServer: false },
    {
      command: `npm run start -- -p ${failurePort}`,
      url: `http://localhost:${failurePort}/credits`,
      reuseExistingServer: false,
      env: { SUPABASE_URL: `http://127.0.0.1:${proxyPort}` },
    },
  ],
});
