/** The live catalogue: the public repository, so Row Level Security applies. */
import "server-only";
import type { Catalogue } from "@/lib/concierge/recommend";
import { getAmenityText, searchProperties } from "@/lib/properties/repository";

export const catalogue: Catalogue = { search: searchProperties, details: getAmenityText };
