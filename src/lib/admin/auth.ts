/**
 * The only way into administrative data. Every admin page, Server Action and route calls
 * this; Row Level Security enforces the same rule again in the database.
 */
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { sessionClient } from "@/lib/admin/session";

export const currentAdmin = cache(async () => {
  const db = sessionClient(await cookies());
  // getUser asks the auth server, so a revoked or expired session is rejected.
  const { data } = await db.auth.getUser();
  if (!data.user) return null;

  const allowed = await db.rpc("is_admin");
  if (allowed.error) throw new Error(`authorization check failed (${allowed.error.code})`);
  if (!allowed.data) return null;

  const profile = await db.from("agent_profiles").select("id, full_name, email").eq("user_id", data.user.id).single();
  if (profile.error) throw new Error(`profile lookup failed (${profile.error.code})`);

  return { db, agentId: profile.data.id, name: profile.data.full_name, email: profile.data.email };
});

export type Admin = NonNullable<Awaited<ReturnType<typeof currentAdmin>>>;

export async function requireAdmin(): Promise<Admin> {
  return (await currentAdmin()) ?? redirect("/admin/login?expired=1");
}
