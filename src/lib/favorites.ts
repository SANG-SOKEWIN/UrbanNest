export const FAVORITES_KEY = "urbannest:favorites";

/** Stored data is untrusted: keep unique strings and ignore everything else. */
export function parseFavorites(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === "string" && v !== ""))] : [];
  } catch {
    return [];
  }
}

export function toggleFavorite(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((v) => v !== id) : [...new Set([...ids, id])];
}
