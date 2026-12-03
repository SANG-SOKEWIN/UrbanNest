import type { Availability, ListingStatus } from "@/types/property";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const formatUsd = (value: number) => usd.format(value);

export function formatPrice(price: number, status: ListingStatus) {
  return status === "rent" ? `${usd.format(price)} / month` : usd.format(price);
}

export const formatDate = (iso: string) => date.format(new Date(`${iso}T00:00:00Z`));

export const availabilityLabel: Record<Availability, string> = {
  available: "Available",
  "under-offer": "Under offer",
  unavailable: "No longer available",
};
