import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, type Locator, type Page } from "@playwright/test";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
export const url = process.env.SUPABASE_URL ?? "";
export const isLocal = /\/\/(127\.0\.0\.1|localhost)[:/]/.test(url);
export const database = () => createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

/** A throwaway administrator for one test file. Local database only. */
export async function createTestAdmin() {
  const email = `e2e-admin-${randomUUID()}@urbannest.example`;
  const password = randomUUID();
  const db = database();
  const user = await db.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: "admin" } });
  if (user.error) throw user.error;
  const profile = await db.from("agent_profiles").insert({ user_id: user.data.user.id, email, full_name: "E2E Admin" }).select("id").single();
  if (profile.error) throw profile.error;

  return {
    email,
    password,
    agentId: profile.data.id as string,
    async remove() {
      await db.from("agent_profiles").delete().eq("email", email);
      await db.auth.admin.deleteUser(user.data.user.id);
    },
  };
}

export async function signIn(page: Page, admin: { email: string; password: string }) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Password").fill(admin.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
}

export async function choose(scope: Page | Locator, label: string | RegExp, option: string) {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await scope.getByRole("option", { name: option, exact: true }).click();
}
