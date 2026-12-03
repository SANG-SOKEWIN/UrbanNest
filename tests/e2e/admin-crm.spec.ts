import { expect, test } from "@playwright/test";
import { createTestAdmin, database, isLocal, signIn } from "./admin-helpers";
import { createLead, removeLeads } from "./admin-seed";

test.skip(!isLocal, "Creates records, so it runs against the local database only.");
test.describe.configure({ mode: "serial" });

const NAME = "CRM Test Person";
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
let lead: { id: string; reference: string };
test.beforeAll(async () => {
  admin = await createTestAdmin();
  await removeLeads(NAME);
  lead = await createLead(NAME);
});
test.afterAll(async () => {
  await removeLeads(NAME);
  await database().from("agent_profiles").delete().eq("email", "crm-agent@urbannest.example");
  await admin?.remove();
});

test("find a lead, work it, and see it move in the pipeline", async ({ page }) => {
  await signIn(page, admin);
  await page.goto("/admin/settings");
  await page.getByLabel("Name", { exact: true }).fill("CRM Test Agent");
  await page.getByLabel("Email", { exact: true }).fill("crm-agent@urbannest.example");
  await page.getByRole("button", { name: "Add agent" }).click();
  await expect(page.getByRole("cell", { name: "CRM Test Agent" })).toBeVisible();

  await page.goto("/admin/leads");
  await page.getByLabel("Search").fill(lead.reference);
  await page.getByRole("button", { name: "Apply" }).click();
  await page.getByRole("link", { name: lead.reference }).click();
  await expect(page.getByRole("heading", { name: NAME })).toBeVisible();

  await page.getByRole("combobox", { name: "Stage" }).selectOption("contacted");
  await page.getByRole("button", { name: "Save stage" }).click();
  await expect(page.getByText("Stage changed from new to contacted")).toBeVisible();
  await page.getByRole("combobox", { name: "Assigned agent" }).selectOption({ label: "CRM Test Agent" });
  await page.getByRole("button", { name: "Save assigned agent" }).click();
  await expect(page.getByText("Assigned to CRM Test Agent")).toBeVisible();
  await page.getByLabel("Note", { exact: true }).fill("Prefers afternoons.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Prefers afternoons.")).toBeVisible();
  await page.getByLabel("What happened").fill("Spoke briefly.");
  await page.getByRole("button", { name: "Record contact" }).click();
  await expect(page.getByText("Phone: Spoke briefly.")).toBeVisible();

  await page.goto("/admin/pipeline");
  const column = (name: string) => page.getByRole("region", { name, exact: true });
  const card = column("Contacted").getByRole("listitem").filter({ hasText: NAME });
  await expect(card).toBeVisible();
  // Keyboard alternative.
  await card.getByRole("combobox").selectOption("negotiating");
  await card.getByRole("button", { name: /^Save stage/ }).click();
  await expect(column("Negotiating").getByRole("link", { name: NAME })).toBeVisible();
  // Drag and drop.
  // A wide window shows every column. Grab the card by its text, not by a control inside it.
  await page.setViewportSize({ width: 1900, height: 900 });
  await column("Negotiating").getByRole("listitem").filter({ hasText: NAME }).getByText("Property enquiry").dragTo(column("Closed"));
  await expect(column("Closed").getByRole("link", { name: NAME })).toBeVisible();

  await page.goto(`/admin/leads?q=${lead.reference}&status=closed`);
  await expect(page.getByRole("link", { name: lead.reference })).toBeVisible();
  expect((await database().from("leads").select("status").eq("id", lead.id).single()).data?.status).toBe("closed");
});
