import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

/**
 * Optimistic gate for the admin area. Every admin page, server action and API route
 * checks the session again on its own; this only saves a round trip for signed-out visitors.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isLogin = pathname === "/admin/login";
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  if (pathname.startsWith("/api/admin")) {
    return session ? NextResponse.next() : NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session && !isLogin) return NextResponse.redirect(new URL("/admin/login", req.url));
  if (session && isLogin) return NextResponse.redirect(new URL("/admin", req.url));

  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
