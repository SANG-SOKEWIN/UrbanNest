/** Who counts as an administrator, checked against the real local database. */
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { createAdmin } from "../../scripts/admin";
import { anonClient, serviceClient } from "./helpers";

const service = serviceClient();
const email = `admin-${randomUUID()}@urbannest.example`;
const password = randomUUID();
let userId = "";

afterAll(async () => {
  await service.from("agent_profiles").delete().eq("email", email);
  await service.auth.admin.deleteUser(userId);
});

async function signedIn() {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return client;
}

describe("administrator accounts", () => {
  it("are created by the script, and can be re-run safely", async () => {
    userId = await createAdmin(service, { email, name: "Test Admin", password });
    expect(await createAdmin(service, { email, name: "Test Admin", password })).toBe(userId);
    expect((await (await signedIn()).rpc("is_admin")).data).toBe(true);
  });
  it("rejects weak passwords", async () => {
    await expect(createAdmin(service, { email, name: "x", password: "short" })).rejects.toThrow("at least 12");
  });
  it("lose access as soon as the profile is deactivated, even with a valid token", async () => {
    const client = await signedIn();
    await service.from("agent_profiles").update({ is_active: false }).eq("user_id", userId);
    expect((await client.rpc("is_admin")).data).toBe(false);
    expect((await client.from("leads").select("id")).data).toEqual([]);
    await service.from("agent_profiles").update({ is_active: true }).eq("user_id", userId);
  });
  it("cannot be self-registered", async () => {
    const result = await anonClient().auth.signUp({ email: `x-${randomUUID()}@urbannest.example`, password });
    expect(result.error?.message).toMatch(/signups? (not allowed|are disabled)|disabled/i);
  });
  it("are not granted by a role the user writes themselves", async () => {
    const client = await signedIn();
    await service.auth.admin.updateUserById(userId, { app_metadata: { role: null } });
    await client.auth.updateUser({ data: { role: "admin" } });
    await client.auth.refreshSession();
    expect((await client.rpc("is_admin")).data).toBe(false);
    await service.auth.admin.updateUserById(userId, { app_metadata: { role: "admin" } });
  });
});
