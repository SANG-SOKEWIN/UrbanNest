"use server";

import { headers } from "next/headers";
import { catalogue } from "@/lib/concierge/catalogue";
import { aiConfig } from "@/lib/concierge/config";
import { regionAllowed } from "@/lib/concierge/guard";
import { consumeQuota } from "@/lib/concierge/quota";
import { respond } from "@/lib/concierge/service";
import { answer } from "@/lib/concierge/recommend";
import type { AskInput, Criteria, Lang } from "@/lib/concierge/types";
import { cleanCriteria } from "@/lib/concierge/understanding";

async function visitor() {
  const requestHeaders = await headers();
  return {
    // Vercel sets these headers itself, so visitors cannot choose their own values there.
    address: requestHeaders.get("x-forwarded-for")?.split(",")[0].trim() || "unknown",
    allowed: regionAllowed(requestHeaders.get("x-vercel-ip-country"), Boolean(process.env.VERCEL)),
  };
}

/** What the panel should offer before anything is typed. Reveals no configuration values. */
export async function conciergeStatus() {
  const config = aiConfig();
  const { allowed } = await visitor();
  return {
    offered: allowed && (config.mode === "public" || (config.mode === "tester" && config.testerCode !== "")),
    testerOnly: config.mode === "tester",
    testerCode: config.mode !== "off" && config.testerCode !== "",
    region: allowed,
  };
}

/** A public endpoint: everything in `input` is untrusted and checked in the service. */
export async function askConcierge(input: AskInput) {
  const config = aiConfig();
  const { address, allowed } = await visitor();
  return respond(input, { catalogue, config, regionAllowed: allowed, consume: (pool) => consumeQuota(config, pool, address) });
}

/** Choices made with buttons go straight to the database: no text and no AI involved. */
export async function guidedSearch(wanted: Criteria, lang: Lang) {
  const criteria = cleanCriteria(wanted);
  const understanding = { lang, intent: "search" as const, criteria: {}, clear: [], compare: [], faq: null };
  const language: Lang = lang === "km" ? "km" : "en";
  return answer(criteria, understanding, language, catalogue);
}
