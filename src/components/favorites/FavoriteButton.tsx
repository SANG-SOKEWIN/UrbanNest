"use client";

import { Heart } from "lucide-react";
import { useFavorites } from "@/components/favorites/useFavorites";

interface Props {
  id: string;
  title: string;
  /** "icon" sits on a card photo; "label" is a full button. */
  variant?: "icon" | "label";
}

export function FavoriteButton({ id, title, variant = "icon" }: Props) {
  const { ids, ready, toggle } = useFavorites();
  const saved = ids.includes(id);
  const icon = <Heart aria-hidden size={20} className={saved ? "fill-current" : ""} />;
  const shared = {
    type: "button" as const,
    onClick: () => toggle(id),
    disabled: !ready,
    "aria-pressed": saved,
  };

  if (variant === "label") {
    return (
      <button {...shared} className="eyebrow flex min-h-13 flex-1 items-center justify-center gap-2 border border-line px-4 text-forest transition-colors hover:border-forest">
        {icon} {saved ? "Saved" : "Save"}
        <span className="sr-only"> {title} to favorites</span>
      </button>
    );
  }

  return (
    <button {...shared} aria-label={`Save ${title} to favorites`} className="absolute top-3 right-3 z-10 flex size-12 items-center justify-center bg-ivory text-forest transition-colors hover:bg-white">
      {icon}
    </button>
  );
}
