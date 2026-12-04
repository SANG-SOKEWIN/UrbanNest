"use client";

import { MessageCircle } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";

// The panel, its fonts and its logic load only when someone opens it.
const Panel = dynamic(() => import("@/components/concierge/Panel").then((m) => m.Panel), { ssr: false });

export function ConciergeLauncher() {
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label="Open UrbanNest Concierge"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setLoaded(true);
          setOpen(true);
        }}
        className={`fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center bg-forest text-ivory shadow-lg shadow-black/25 transition-colors hover:bg-forest-deep sm:right-6 ${open ? "invisible" : ""}`}
      >
        <MessageCircle aria-hidden size={24} />
      </button>
      {loaded && (
        <Panel
          open={open}
          onClose={() => {
            setOpen(false);
            requestAnimationFrame(() => button.current?.focus());
          }}
        />
      )}
    </>
  );
}
