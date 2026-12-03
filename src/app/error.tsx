"use client";

import { Button } from "@/components/ui/Button";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="container-page flex min-h-[70svh] flex-col items-start justify-center pt-header">
      <h1 className="text-5xl">Something went wrong on our side.</h1>
      <p className="body-copy mt-4">Please try loading the page again.</p>
      <Button className="mt-8" onClick={() => retry()}>Try again</Button>
    </div>
  );
}
