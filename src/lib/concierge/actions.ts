"use server";

import { headers } from "next/headers";
import { catalogue } from "@/lib/concierge/catalogue";
import { aiConfig } from "@/lib/concierge/config";
import { regionAllowed } from "@/lib/concierge/guard";
import { respond } from "@/lib/concierge/service";
import type { AskInput } from "@/lib/concierge/types";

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
