export const LOCATIONS = ["Phnom Penh", "Siem Reap", "Kampot", "Sihanoukville"] as const;
export const PROPERTY_TYPES = ["Villa", "Apartment", "Townhouse", "House"] as const;

export type Location = (typeof LOCATIONS)[number];
export type PropertyType = (typeof PROPERTY_TYPES)[number];
export type ListingStatus = "sale" | "rent";
export type Availability = "available" | "under-offer" | "unavailable";

export interface PropertyImage {
  src: string;
  alt: string;
}

export interface Property {
  id: string;
  slug: string;
  title: string;
  district: string;
  location: Location;
  type: PropertyType;
  status: ListingStatus;
  /** USD. Total price for sales, monthly price for rentals. */
  price: number;
  bedrooms: number;
  bathrooms: number;
  /** Floor area in square metres. */
  area: number;
  /** One string per paragraph. */
  description: string[];
  /** Facilities and services. */
  amenities: string[];
  /** Characteristics of the home itself. */
  features: string[];
  cover: PropertyImage;
  gallery: PropertyImage[];
  featured: boolean;
  availability: Availability;
  /** ISO date, YYYY-MM-DD. */
  listedAt: string;
}

/** The fields a listing card needs. */
export type PropertySummary = Pick<
  Property,
  | "id" | "slug" | "title" | "district" | "location" | "type" | "status" | "price"
  | "bedrooms" | "bathrooms" | "area" | "cover" | "availability"
>;
