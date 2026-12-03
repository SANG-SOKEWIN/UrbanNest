"use client";

import { Share2 } from "lucide-react";
import { useState } from "react";

export function ShareButton({ title }: { title: string }) {
  const [message, setMessage] = useState("");
  const [manualUrl, setManualUrl] = useState("");

  const share = async () => {
    const url = window.location.href;
    setMessage("");
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage("Link copied to your clipboard.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return; // share sheet dismissed
      setManualUrl(url);
      setMessage("Copy the link below to share this home.");
    }
  };

  return (
    <>
      <button type="button" onClick={share} className="eyebrow flex min-h-13 flex-1 items-center justify-center gap-2 border border-line px-4 text-forest transition-colors hover:border-forest">
        <Share2 aria-hidden size={20} /> Share
      </button>
      <p role="status" className="basis-full text-sm text-stone empty:hidden">{message}</p>
      {manualUrl && (
        <input readOnly aria-label="Link to this home" value={manualUrl} onFocus={(e) => e.target.select()} className="min-h-12 basis-full border border-line bg-white px-3 text-sm" />
      )}
    </>
  );
}
