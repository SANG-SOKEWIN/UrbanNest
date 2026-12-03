"use client";

import { useTransition } from "react";
import { button } from "@/components/admin/ui";

export default function AdminError({ retry }: { error: Error; retry: () => void }) {
  const [pending, start] = useTransition();
  return (
    <div role="alert" className="py-20 text-center">
      <h1 className="text-3xl">This page could not be loaded.</h1>
      <p className="mt-2 text-stone">The database did not respond as expected. No changes were made.</p>
      <button type="button" className={`${button} mt-6`} disabled={pending} onClick={() => start(() => retry())}>Try again</button>
    </div>
  );
}
