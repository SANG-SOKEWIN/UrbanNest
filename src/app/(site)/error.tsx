"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="container-page flex min-h-[70svh] flex-col items-start justify-center pt-header">
      <h1 className="max-w-2xl text-5xl">We can’t load this page right now.</h1>
      <p className="body-copy mt-4 max-w-lg">Our listings service didn’t respond. This is usually temporary, so please try again in a moment.</p>
      <Button className="mt-8" disabled={pending} onClick={() => startTransition(() => retry())}>
        {pending ? "Trying again…" : "Try again"}
      </Button>
    </div>
  );
}
