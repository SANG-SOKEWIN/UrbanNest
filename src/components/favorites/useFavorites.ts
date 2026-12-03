"use client";

import { useMemo, useSyncExternalStore } from "react";
import { FAVORITES_KEY, parseFavorites, toggleFavorite } from "@/lib/favorites";

const listeners = new Set<() => void>();
/** Used only when the browser refuses to write to storage. */
let fallback: string | null = null;

function read() {
  if (fallback !== null) return fallback;
  try {
    return window.localStorage.getItem(FAVORITES_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function write(ids: string[]) {
  const value = JSON.stringify(ids);
  try {
    window.localStorage.setItem(FAVORITES_KEY, value);
    fallback = null;
  } catch {
    fallback = value;
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify); // changes made in other tabs
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

/**
 * The server and the first client render both see `ready: false`, which avoids hydration
 * mismatches. Saved ids appear immediately afterwards.
 */
export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const ids = useMemo(() => parseFavorites(raw), [raw]);

  return {
    ready: raw !== null,
    ids,
    toggle: (id: string) => write(toggleFavorite(parseFavorites(read()), id)),
    remove: (remove: string[]) => write(parseFavorites(read()).filter((id) => !remove.includes(id))),
  };
}
