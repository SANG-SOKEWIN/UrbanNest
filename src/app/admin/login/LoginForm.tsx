"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { signIn } from "@/lib/admin/auth-actions";

const input = "mt-1.5 block min-h-12 w-full border border-line bg-white px-4 text-base";

export function LoginForm() {
  const [error, action, pending] = useActionState(signIn, "");

  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="eyebrow block text-forest">Email<input className={input} type="email" name="email" autoComplete="username" required /></label>
      <label className="eyebrow block text-forest">Password<input className={input} type="password" name="password" autoComplete="current-password" required /></label>
      <p role="alert" className="text-sm font-medium text-red-800 empty:hidden">{error}</p>
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}
