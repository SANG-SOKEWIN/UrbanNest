/**
 * What a message means, as structured data. Both the keyword parser and Gemini produce
 * this shape; everything the visitor sees is generated from it by our own code.
 */
import { AMENITIES, emptyCriteria, type Amenity, type Criteria, type Lang } from "@/lib/concierge/types";
import { LOCATIONS, PROPERTY_TYPES, type Location } from "@/types/property";

export const FAQ_IDS = ["locations", "types", "services", "viewing", "buying", "renting", "demo", "privacy", "advice", "greeting"] as const;
export type FaqId = (typeof FAQ_IDS)[number];

export interface Understanding {
  lang: Lang;
  intent: "search" | "compare" | "faq" | "offtopic";
  /** Only what this message states. */
  criteria: Partial<Criteria>;
  /** Constraints the visitor asked to drop. */
  clear: (keyof Criteria)[];
  compare: Location[];
  faq: FaqId | null;
}

export const DISTRICTS = [
  "Tonle Bassac", "Daun Penh", "Boeung Keng Kang", "Toul Tompoung", "Tuol Kork", "Koh Pich", "Chroy Changvar", "Sen Sok",
  "Svay Dangkum", "Wat Bo", "Sala Kamreuk", "Slor Kram", "Kampong Bay", "Old Market", "Teuk Chhou", "Otres", "Victory Hill",
];

const MAX_PRICE = 100_000_000;
const KEYS = Object.keys(emptyCriteria) as (keyof Criteria)[];
const whole = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? Math.round(value) : null;
const oneOf = <T extends string>(value: unknown, list: readonly T[]) => list.find((item) => item === value) ?? null;

/**
 * Accepts untrusted criteria (from a browser or a model): only known keys with valid values
 * survive. Free text is limited to a known district and an ISO date or month.
 */
export function cleanCriteria(raw: unknown): Criteria {
  const input = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const district = typeof input.district === "string" ? input.district.trim().toLowerCase() : "";
  const moveIn = typeof input.moveIn === "string" && /^20\d\d-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/.test(input.moveIn) ? input.moveIn : null;

  return {
    status: oneOf(input.status, ["sale", "rent"] as const),
    location: oneOf(input.location, LOCATIONS),
    district: DISTRICTS.find((d) => d.toLowerCase() === district) ?? null,
    type: oneOf(input.type, PROPERTY_TYPES),
    minPrice: whole(input.minPrice, 1, MAX_PRICE),
    maxPrice: whole(input.maxPrice, 1, MAX_PRICE),
    beds: whole(input.beds, 1, 20),
    baths: whole(input.baths, 1, 20),
    amenities: Array.isArray(input.amenities) ? AMENITIES.filter((a) => (input.amenities as unknown[]).includes(a)) : [],
    moveIn,
  };
}

/**
 * Adds criteria the keyword parser read plainly but the model left out. The model wins
 * wherever it gave a value, and anything it asked to clear stays cleared.
 */
export function fillGaps(model: Understanding, parsed: Understanding): Understanding {
  // A bare district name such as "tk" is a search, even if the model did not recognise it.
  if (model.intent === "offtopic" && parsed.criteria.district) return { ...model, intent: "search", criteria: parsed.criteria };
  if (model.intent !== "search" && model.intent !== "compare") return model;
  const gaps = Object.entries(parsed.criteria).filter(
    ([key, value]) => value !== null && !(key in model.criteria) && !model.clear.includes(key as keyof Criteria),
  );
  const clear = [...new Set([...model.clear, ...parsed.clear.filter((key) => !(key in model.criteria))])];
  return { ...model, clear, criteria: { ...Object.fromEntries(gaps), ...model.criteria } };
}

/** Context carries forward; a new value replaces an old one; `clear` removes. */
export function mergeCriteria(previous: Criteria, next: Partial<Criteria>, clear: (keyof Criteria)[] = []): Criteria {
  const merged = { ...previous };
  // A district is part of a location, so "any location" drops both.
  const dropped = clear.includes("location") ? [...clear, "district" as const] : clear;
  for (const key of dropped) if (KEYS.includes(key)) Object.assign(merged, { [key]: emptyCriteria[key] });
  // Sale prices and monthly rents are different quantities: switching drops old bounds.
  if (next.status && previous.status && next.status !== previous.status) {
    merged.minPrice = null;
    merged.maxPrice = null;
  }
  if (next.location && next.location !== previous.location) merged.district = null;
  for (const key of KEYS) {
    const value = next[key];
    if (value === null || value === undefined) continue;
    Object.assign(merged, { [key]: key === "amenities" ? [...new Set([...merged.amenities, ...(value as Amenity[])])] : value });
  }
  // A stated budget implies buying or renting when it is unambiguous.
  const budget = merged.maxPrice ?? merged.minPrice;
  if (!merged.status && budget) merged.status = budget >= 20_000 ? "sale" : "rent";
  return merged;
}
