/** Server-side Supabase session. Cookies are httpOnly: browser scripts cannot read tokens. */
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { requireEnv } from "@/lib/supabase/config";

export interface CookieStore {
  getAll: () => { name: string; value: string }[];
  set: (name: string, value: string, options: CookieOptions) => void;
}

export function sessionClient(cookies: CookieStore) {
  return createServerClient<Database>(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_PUBLISHABLE_KEY"), {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.SUPABASE_URL?.startsWith("http://"), path: "/" },
    cookies: {
      getAll: () => cookies.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) cookies.set(name, value, options);
        } catch {
          // Server Components cannot write cookies; the proxy refreshes them instead.
        }
      },
    },
  });
}
