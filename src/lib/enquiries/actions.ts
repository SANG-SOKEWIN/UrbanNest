"use server";

import { headers } from "next/headers";
import { enquiryDependencies } from "@/lib/enquiries/server";
import { submitEnquiry } from "@/lib/enquiries/service";

/** A public endpoint: all input is untrusted and validated in the service. */
export async function sendEnquiry(input: unknown) {
  const requestHeaders = await headers();
  // Vercel sets this header itself, so visitors cannot choose their own value there.
  const address = requestHeaders.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return submitEnquiry(input, enquiryDependencies(address));
}
