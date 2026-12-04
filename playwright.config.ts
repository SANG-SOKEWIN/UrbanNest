import { defineConfig, devices } from "@playwright/test";

const port = 3100;
/** A second server whose database address is controlled by the failure tests. */
const failurePort = 3101;
export const proxyPort = 3199;
export const telegramPort = 3198;
export const geminiPort = 3197;
export const accessCode = "e2e-only-access-code";
export const retrySecret = "e2e-only-retry-secret-0123456789abcdef";

/** Set explicitly so that values in .env.local can never cause a live Telegram message. */
const testEnv = {
  ENQUIRY_ACCESS_CODE: accessCode,
  ENQUIRY_RATE_LIMIT: "1000",
  TELEGRAM_NOTIFICATIONS_ENABLED: "true",
  TELEGRAM_BOT_TOKEN: "000000:stub-token",
  TELEGRAM_CHAT_ID: "1",
  TELEGRAM_API_BASE_URL: `http://127.0.0.1:${telegramPort}`,
  NOTIFICATION_RETRY_SECRET: retrySecret,
  // Gemini is always a local stand-in here, whatever .env.local contains.
  GEMINI_API_KEY: "stub-key",
  GEMINI_API_BASE_URL: `http://127.0.0.1:${geminiPort}`,
  CONCIERGE_AI_MODE: "public",
  CONCIERGE_DAILY_BUDGET: "5000",
  CONCIERGE_VISITOR_DAILY_LIMIT: "5000",
  CONCIERGE_PER_MINUTE_LIMIT: "5000",
  CONCIERGE_TESTER_CODE: "e2e-only-tester-code",
  CONCIERGE_TESTER_DAILY_BUDGET: "5000",
};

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
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } }, testIgnore: /database-failure|admin/ },
    { name: "tablet", use: { viewport: { width: 820, height: 1180 }, hasTouch: true }, testIgnore: /database-failure|admin/ },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" }, testIgnore: /database-failure|admin/ },
    // Dashboard tests change listings, so they run after the public tests, one at a time.
    { name: "admin", testMatch: /admin.*\.spec\.ts/, dependencies: ["desktop", "tablet", "mobile"], fullyParallel: false, use: { viewport: { width: 1440, height: 900 } } },
    { name: "database-failure", testMatch: /database-failure/, use: { baseURL: `http://localhost:${failurePort}` } },
  ],
  webServer: [
    { command: `node tests/e2e/gemini-stub.mjs ${geminiPort}`, url: `http://127.0.0.1:${geminiPort}/requests`, reuseExistingServer: false },
    { command: `node tests/e2e/telegram-stub.mjs ${telegramPort}`, url: `http://127.0.0.1:${telegramPort}/messages`, reuseExistingServer: false },
    { command: `npm run start -- -p ${port}`, url: `http://localhost:${port}/credits`, reuseExistingServer: false, env: testEnv },
    {
      command: `npm run start -- -p ${failurePort}`,
      url: `http://localhost:${failurePort}/credits`,
      reuseExistingServer: false,
      env: { ...testEnv, CONCIERGE_AI_MODE: "off", TELEGRAM_NOTIFICATIONS_ENABLED: "false", SUPABASE_URL: `http://127.0.0.1:${proxyPort}` },
    },
  ],
});
