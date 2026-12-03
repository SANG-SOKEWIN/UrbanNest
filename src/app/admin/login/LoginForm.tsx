"use client";

import { useActionState } from "react";
import { fieldLabel, input, primary } from "@/components/admin/ui";
import { signIn } from "@/lib/admin/auth-actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(signIn, "");

  return (
    <form action={action} className="mt-5 space-y-4">
      <label className="block"><span className={fieldLabel}>Email</span><input className={input} type="email" name="email" autoComplete="username" required /></label>
      <label className="block"><span className={fieldLabel}>Password</span><input className={input} type="password" name="password" autoComplete="current-password" required /></label>
      <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 font-medium text-danger empty:hidden">{error}</p>
      <button type="submit" className={`${primary} w-full`} disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
