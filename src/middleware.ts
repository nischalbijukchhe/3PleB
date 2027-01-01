import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_ADMIN = new Set(["/admin/login"]);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get("pc_session")?.value;

  if (pathname.startsWith("/api/admin") && !session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  if ((pathname.startsWith("/admin") && !PUBLIC_ADMIN.has(pathname) && !session) || (pathname.startsWith("/preview") && !session)) {
    const login = new URL("/admin/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  const response = NextResponse.next();
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin") || pathname.startsWith("/preview")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/preview/:path*"],
};
