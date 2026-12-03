/** Appointments and alert retries. Telegram is the local stand-in. */
import { expect, test } from "@playwright/test";
import { telegramPort } from "../../playwright.config";
import { createTestAdmin, database, isLocal, signIn } from "./admin-helpers";
import { createLead, removeLeads } from "./admin-seed";

test.skip(!isLocal, "Creates records, so it runs against the local database only.");
test.describe.configure({ mode: "serial" });

const NAME = "Appointment Test";
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
let first: { id: string; reference: string };
test.beforeAll(async () => {
  admin = await createTestAdmin();
  await removeLeads(NAME);
  first = await createLead(`${NAME} One`, "viewing", 8);
  await createLead(`${NAME} Two`, "viewing", 8);
});
test.afterAll(async () => {
  await removeLeads(NAME);
  await admin?.remove();
});

const viewingOf = async (leadId: string) => (await database().from("viewing_requests").select("*").eq("lead_id", leadId).single()).data!;

test("confirm, refuse a clash, reschedule and cancel", async ({ page }) => {
  await signIn(page, admin);
  await page.goto("/admin/appointments?view=list");
  const item = (name: string) => page.getByRole("listitem").filter({ hasText: name });
  const manage = async (name: string) => item(name).locator("summary").click();

  await manage(`${NAME} One`);
  await item(`${NAME} One`).getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("Appointment saved.")).toBeVisible();
  expect((await viewingOf(first.id)).status).toBe("confirmed");

  await manage(`${NAME} Two`);
  await item(`${NAME} Two`).getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("overlaps another confirmed viewing")).toBeVisible();

  await manage(`${NAME} One`);
  await item(`${NAME} One`).getByLabel("Time (Cambodia)").selectOption("15:00");
  await item(`${NAME} One`).getByRole("button", { name: "Reschedule" }).click();
  await expect(page.getByText("Appointment saved.")).toBeVisible();
  expect((await viewingOf(first.id)).scheduled_time).toBe("15:00:00");

  await page.goto(`/admin/appointments?view=calendar&month=${(await viewingOf(first.id)).scheduled_date!.slice(0, 7)}`);
  await expect(page.getByRole("link", { name: new RegExp(`15:00 ${NAME} One`) })).toBeVisible();

  await page.goto("/admin/appointments?view=list");
  await manage(`${NAME} One`);
  await item(`${NAME} One`).getByRole("button", { name: "Cancel viewing" }).click();
  await expect(item(`${NAME} One`).getByText("Cancelled", { exact: true })).toBeVisible();
  await page.goto(`/admin/leads/${first.id}`);
  await expect(page.getByText(/Viewing rescheduled to/)).toBeVisible();
});

test("retry a failed alert once", async ({ page, request }) => {
  const db = database();
  await db.from("notification_logs").update({ status: "failed", attempt_count: 1, error: "HTTP 500: test" }).eq("lead_id", first.id);
  await signIn(page, admin);
  await page.goto("/admin/notifications");
  await page.getByRole("button", { name: `Retry alert for ${first.reference}` }).click();
  await expect(page.getByText("The alert was sent.")).toBeVisible();
  await expect(page.getByRole("button", { name: `Retry alert for ${first.reference}` })).toHaveCount(0);
  const messages: string[] = await (await request.get(`http://127.0.0.1:${telegramPort}/messages`)).json();
  expect(messages.filter((m) => m.includes(first.reference))).toHaveLength(1);

  await db.from("notification_logs").update({ status: "failed", attempt_count: 5 }).eq("lead_id", first.id);
  await page.reload();
  await expect(page.getByText("Limit reached").first()).toBeVisible();
});
