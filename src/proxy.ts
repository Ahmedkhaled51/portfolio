import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Fast gate for /admin: no session cookie → login page.
 * This is NOT authorization; every admin page and Server Action calls requireAdmin().
 */
export function proxy(request: NextRequest) {
  // Server Action POSTs pass through: the action itself answers UNAUTHORIZED, so the
  // form can keep the admin's typed values instead of receiving a redirect.
  const isServerAction = request.method === "POST" && request.headers.has("next-action");
  if (!isServerAction && !getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/((?!login$).*)"],
};
