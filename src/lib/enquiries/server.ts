/** Connects the enquiry service to this deployment's configuration. */
import "server-only";
import { telegramConfig } from "@/lib/enquiries/telegram";
import { getSummariesByIds } from "@/lib/properties/repository";
import { createDatabaseClient } from "@/lib/supabase/client";
import { requireEnv } from "@/lib/supabase/config";

/** Bypasses Row Level Security. Used only to record enquiries and their notifications. */
export const privateDatabase = () => createDatabaseClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"));

export function enquiryDependencies(clientAddress: string) {
  return {
    accessCode: process.env.ENQUIRY_ACCESS_CODE ?? "",
    database: privateDatabase,
    findProperty: async (id: string) => (await getSummariesByIds([id]))[0] ?? null,
    telegram: telegramConfig(),
    clientAddress,
    limit: Number(process.env.ENQUIRY_RATE_LIMIT) || undefined,
    hashSecret: process.env.SUPABASE_SECRET_KEY ?? "",
  };
}
