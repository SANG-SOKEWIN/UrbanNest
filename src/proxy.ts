import { NextResponse, type NextRequest } from "next/server";
import { sessionClient } from "@/lib/admin/session";

/**
 * Keeps the admin session fresh and turns away visitors with no session early.
 * It is not the authorization check: see `lib/admin/auth.ts` and the database policies.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = sessionClient({
    getAll: () => request.cookies.getAll(),
    set: (name, value, options) => {
      request.cookies.set(name, value);
      response = NextResponse.next({ request });
      response.cookies.set(name, value, options);
    },
  });

  const { data } = await db.auth.getUser();
  const login = request.nextUrl.pathname === "/admin/login";

  if (!data.user && !login) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = request.cookies.getAll().some((c) => c.name.startsWith("sb-")) ? "?expired=1" : "";
    response = NextResponse.redirect(url);
  }
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("X-Frame-Options", "DENY");
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
