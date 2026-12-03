"use client";

import { useLinkStatus } from "next/link";

/** Feedback while a detail page is fetched. Must be rendered inside a <Link>. */
export function OpeningHint() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" className="normal-case tracking-normal text-stone">Opening…</span> : null;
}
