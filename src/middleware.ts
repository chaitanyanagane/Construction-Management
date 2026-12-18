import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/token";

const PUBLIC_API_PREFIXES = ["/api/auth/", "/api/setup", "/api/health"];

const PROTECTED_PAGE_PREFIXES = [
  "/account",
  "/dashboard",
  "/production",
  "/dispatch",
  "/tank",
  "/closing",
  "/materials",
  "/rates",
  "/invoices",
  "/customers",
  "/payments",
  "/vehicles",
  "/diesel",
  "/reports",
  "/expenses",
  "/staff",
  "/settings",
  "/audit-logs",
];

function isPublicApi(pathname: string): boolean {
  return PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isProtectedPage(pathname: string): boolean {
  return PROTECTED_PAGE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Protects private application routes and API endpoints at the Edge.
 */
export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    if (isPublicApi(pathname)) {
      return NextResponse.next();
    }
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (isProtectedPage(pathname)) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      // Next normalizes loopback addresses to localhost. Keep the browser's cookie host.
      const host = request.headers.get("host");
      if (loginUrl.hostname === "localhost" && host?.split(":")[0] === "127.0.0.1") {
        loginUrl.hostname = "127.0.0.1";
      }
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/account/:path*",
    "/dashboard/:path*",
    "/production/:path*",
    "/dispatch/:path*",
    "/tank/:path*",
    "/closing/:path*",
    "/materials/:path*",
    "/rates/:path*",
    "/invoices/:path*",
    "/customers/:path*",
    "/payments/:path*",
    "/vehicles/:path*",
    "/diesel/:path*",
    "/reports/:path*",
    "/expenses/:path*",
    "/staff/:path*",
    "/settings/:path*",
    "/audit-logs/:path*",
    "/api/:path*",
  ],
};
