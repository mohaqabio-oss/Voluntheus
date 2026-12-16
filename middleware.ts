import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Public, static, webhook, and cron path prefixes that MUST NEVER be redirected to /login.
 * Defense-in-depth alongside the narrow `config.matcher` below.
 */
const PUBLIC_EXCLUDED_PREFIXES = [
  "/uploads",
  "/teams",
  "/p",
  "/verify",
  "/api/telegram/webhook",
  "/api/cron",
  "/api/auth",
  "/_next",
] as const;

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    PUBLIC_EXCLUDED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
  ) {
    return NextResponse.next();
  }

  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error(
      "Missing required environment variable: NEXTAUTH_SECRET must be set for middleware authentication."
    );
  }

  const token = await getToken({ req, secret });

  if (!token) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/master-admin") && token.globalRole !== "MASTER_ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (
    pathname.startsWith("/oversight") &&
    token.globalRole !== "OFFICIAL_SUPERVISOR" &&
    token.globalRole !== "MASTER_ADMIN"
  ) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (
    pathname.startsWith("/dashboard") &&
    token.globalRole === "OFFICIAL_SUPERVISOR"
  ) {
    return NextResponse.redirect(new URL("/oversight", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/master-admin/:path*", "/oversight/:path*"],
};
