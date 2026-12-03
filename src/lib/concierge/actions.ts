"use server";

import { headers } from "next/headers";
import { catalogue } from "@/lib/concierge/catalogue";
import { aiConfig } from "@/lib/concierge/config";
import { regionAllowed } from "@/lib/concierge/guard";
import { respond } from "@/lib/concierge/service";
import { answer } from "@/lib/concierge/recommend";
import type { AskInput, Criteria, Lang } from "@/lib/concierge/types";
import { cleanCriteria } from "@/lib/concierge/understanding";

/** A public endpoint: everything in `input` is untrusted and checked in the service. */
export async function askConcierge(input: AskInput) {
  const requestHeaders = await headers();
  return respond(input, {
    catalogue,
    config: aiConfig(),
    regionAllowed: regionAllowed(requestHeaders.get("x-vercel-ip-country"), Boolean(process.env.VERCEL)),
    // No budget exists until usage limits are in place.
    consume: async () => false,
  });
}

/** Choices made with buttons go straight to the database: no text and no AI involved. */
export async function guidedSearch(wanted: Criteria, lang: Lang) {
  const criteria = cleanCriteria(wanted);
  const understanding = { lang, intent: "search" as const, criteria: {}, clear: [], compare: [], faq: null };
  const language: Lang = lang === "km" ? "km" : "en";
  return answer(criteria, understanding, language, catalogue);
}
