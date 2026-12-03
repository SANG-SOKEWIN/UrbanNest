"use client";

import { useTransition } from "react";
import { button, card } from "@/components/admin/ui";

export default function AdminError({ retry }: { error: Error; retry: () => void }) {
  const [pending, start] = useTransition();
  return (
    <div role="alert" className={`${card} mx-auto max-w-md p-8 text-center`}>
      <h1 className="text-lg">This page could not be loaded.</h1>
      <p className="mt-1 text-muted">The database did not respond as expected. No changes were made.</p>
      <button type="button" className={`${button} mt-4`} disabled={pending} onClick={() => start(() => retry())}>Try again</button>
    </div>
  );
}
