"use server";

import { getSummariesByIds } from "@/lib/properties/repository";

/**
 * Looks up saved homes for the favorites page. Server Actions are public endpoints,
 * so the input is validated. A failure is reported as `ok: false`, never as "not listed".
 */
export async function loadSavedHomes(ids: unknown) {
  const valid = Array.isArray(ids)
    ? ids.filter((id): id is string => typeof id === "string" && /^UN-\d{1,9}$/.test(id)).slice(0, 100)
    : [];

  try {
    return { ok: true as const, homes: await getSummariesByIds(valid) };
  } catch (error) {
    console.error(error);
    return { ok: false as const };
  }
}
