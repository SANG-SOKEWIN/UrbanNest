/** Shapes exchanged between the chat panel and the server. All visible text is ours, never a model's. */
import type { ListingStatus, Location, PropertySummary, PropertyType } from "@/types/property";

export type Lang = "en" | "km";

export const AMENITIES = ["pool", "parking", "security", "garden", "gym", "furnished", "balcony", "pets"] as const;
export type Amenity = (typeof AMENITIES)[number];

export interface Criteria {
  status: ListingStatus | null;
  location: Location | null;
  district: string | null;
  type: PropertyType | null;
  minPrice: number | null;
  maxPrice: number | null;
  beds: number | null;
  baths: number | null;
  amenities: Amenity[];
  /** ISO date or month, if the visitor mentioned when they want to move. */
  moveIn: string | null;
}

export const emptyCriteria: Criteria = {
  status: null, location: null, district: null, type: null, minPrice: null, maxPrice: null, beds: null, baths: null, amenities: [], moveIn: null,
};

export interface Recommendation {
  property: PropertySummary;
  reasons: string[];
}

export interface ComparisonRow {
  location: Location;
  total: number;
  forSale: number;
  forRent: number;
  saleRange: string | null;
  rentRange: string | null;
  href: string;
}

export type Block =
  | { kind: "text"; text: string }
  | { kind: "properties"; items: Recommendation[]; total: number; href: string }
  | { kind: "compare"; rows: ComparisonRow[] }
  | { kind: "options"; options: { label: string; send: string }[] }
  | { kind: "enquire" };

/**
 * on: Gemini interpreted the message. basic: keyword understanding was used instead,
 * for the stated reason.
 */
export type AiState =
  | { mode: "on" }
  | { mode: "basic"; reason: "off" | "consent" | "region" | "limit" | "error" | "personal" };

export interface Turn {
  blocks: Block[];
  criteria: Criteria;
  lang: Lang;
  ai: AiState;
}

export interface AskInput {
  message: string;
  criteria: Criteria;
  /** Set when the visitor picked a language; otherwise it is detected. */
  lang: Lang | null;
  /** Earlier visitor messages only, for context. */
  history: string[];
  /** Acknowledged that messages go to Google Gemini. */
  consent: boolean;
  testerCode: string;
}

export const MAX_MESSAGE = 500;
export const MAX_HISTORY = 4;
