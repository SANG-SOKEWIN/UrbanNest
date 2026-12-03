"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionClient } from "@/lib/admin/session";

export async function signIn(_: string, form: FormData): Promise<string> {
  const email = String(form.get("email") ?? "").trim().slice(0, 254);
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (!email || !password) return "Enter your email address and password.";

  const db = sessionClient(await cookies());
  const { error } = await db.auth.signInWithPassword({ email, password });
  // One message for every failure, so it reveals nothing about which accounts exist.
  const refused = "Those details were not accepted.";
  if (error) return error.status === 429 ? "Too many attempts. Please wait a few minutes." : refused;

  const allowed = await db.rpc("is_admin");
  if (!allowed.data) {
    await db.auth.signOut();
    return refused;
  }
  redirect("/admin");
}

export async function signOut() {
  const db = sessionClient(await cookies());
  await db.auth.signOut();
  redirect("/admin/login?signedout=1");
}
