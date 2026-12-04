/** Checks made before anything may leave for the AI provider. */
import { westernDigits } from "@/lib/concierge/parse";

/**
 * Google's terms: free ("unpaid") services may not be offered to users in the European
 * Economic Area, Switzerland or the United Kingdom.
 */
const BLOCKED = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL",
  "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "CH", "GB",
]);

/** On Vercel an unknown country is refused; elsewhere (local development) there is no header. */
export function regionAllowed(country: string | null, onVercel: boolean) {
  return country ? !BLOCKED.has(country.toUpperCase()) : !onVercel;
}

/** A best-effort filter for email addresses and phone numbers; it cannot recognise names. */
export function looksPersonal(message: string) {
  const text = westernDigits(message);
  return (
    /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text) ||
    /\+\s?\d[\d\s().-]{7,}\d/.test(text) ||
    /(?<![\d$,.])0\d{1,2}[\s.-]?\d{3}[\s.-]?\d{3,4}(?![\d,])/.test(text)
  );
}
